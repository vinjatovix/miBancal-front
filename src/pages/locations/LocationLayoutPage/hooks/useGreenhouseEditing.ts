import { useCallback, useEffect, useRef } from 'react';

import type {
  DraftPlacement,
  GreenhouseMeta,
  ResolvedBed,
  ResolvedGreenhouse
} from '../../../../components/beds/layout/utils/layoutTypes';
import type { Point } from '../../../../components/beds/layout/utils/layoutGeometry';
import { findBedAtPoint } from '../../../../components/beds/layout/utils/plantPlacementGeometry';
import {
  applySnap,
  GRID_SPACING_CM
} from '../../../../components/beds/layout/utils/snapConfig';
import { t } from '../../../../i18n/core/t';
import { useToastActions } from '../../../../shared/toast/useToast';
import {
  capturedBeds,
  rotateCarried,
  translateCarried
} from '../../../../shared/utils/greenhouse/carryBeds';
import { findGreenhousePlacement } from '../../../../shared/utils/greenhouse/findGreenhousePlacement';
import { greenhouseToPlacement } from '../../../../shared/utils/greenhouse/greenhousePlacement';
import type { BedPosition } from '../../../../types/Location/LocationLayout';
import { samePlacement } from './placementEquality';
import {
  bedsToTurn,
  gestureAfterTurn,
  type RotationGesture
} from './rotationGesture';
import type { PlacementEntry } from './useLayoutDraft';
import type { EditAction, PlacementMove } from './useLayoutEditHistory';

export interface UseGreenhouseEditingParams {
  readonly placedBeds: readonly ResolvedBed[];
  readonly placedGreenhouses: readonly ResolvedGreenhouse[];
  readonly greenhouseMetas: ReadonlyMap<string, GreenhouseMeta>;
  readonly viewBox: string;
  readonly gridSnapEnabled: boolean;
  readonly selectedGreenhouseId: string | null;
  readonly selectGreenhouse: (id: string | null) => void;
  readonly currentPlacement: (id: string) => DraftPlacement;
  readonly placeMany: (entries: readonly PlacementEntry[]) => void;
  readonly pushHistory: (action: EditAction) => void;
}

export interface GreenhouseEditing {
  readonly startDrag: (id: string) => void;
  readonly dragTo: (dx: number, dy: number) => void;
  readonly endDrag: () => void;
  readonly rotate: (delta: number, id?: string) => void;
  readonly unplace: () => void;
  readonly place: (id: string, visibleViewBox?: string) => void;
  readonly surfaceTap: (point: Point) => void;
}

interface DragSession {
  readonly greenhouse: ResolvedGreenhouse;
  readonly carried: readonly ResolvedBed[];
  raw: BedPosition;
  latest: readonly PlacementEntry[];
}

function entryOf(
  item: { readonly id: string; readonly rotation: number },
  position: BedPosition | null
): PlacementEntry {
  return { id: item.id, placement: { position, rotation: item.rotation } };
}

function entriesOf(
  greenhouse: ResolvedGreenhouse,
  carried: readonly ResolvedBed[]
): readonly PlacementEntry[] {
  return [greenhouse, ...carried].map((item) => entryOf(item, item.position));
}

function toMoves(
  from: readonly PlacementEntry[],
  to: readonly PlacementEntry[]
): readonly PlacementMove[] {
  return from.map((entry, index) => ({
    id: entry.id,
    from: entry.placement,
    to: (to[index] ?? entry).placement
  }));
}

function hasMoved(moves: readonly PlacementMove[]): boolean {
  return moves.some(({ from, to }) => !samePlacement(from, to));
}

export function useGreenhouseEditing(
  params: UseGreenhouseEditingParams
): GreenhouseEditing {
  const toast = useToastActions();
  const paramsRef = useRef(params);
  useEffect(() => {
    paramsRef.current = params;
  });
  const sessionRef = useRef<DragSession | null>(null);
  const gestureRef = useRef<RotationGesture | null>(null);
  useEffect(() => {
    gestureRef.current = null;
  }, [params.selectedGreenhouseId]);

  const commit = useCallback((moves: readonly PlacementMove[]) => {
    if (!hasMoved(moves)) return;
    const { placeMany, pushHistory } = paramsRef.current;
    placeMany(moves.map(({ id, to }) => ({ id, placement: to })));
    pushHistory({ type: 'move-group', moves });
  }, []);

  const startDrag = useCallback((id: string) => {
    const { placedGreenhouses, placedBeds } = paramsRef.current;
    const greenhouse = placedGreenhouses.find((item) => item.id === id);
    if (!greenhouse) return;
    const carried = capturedBeds(greenhouse, placedBeds);
    sessionRef.current = {
      greenhouse,
      carried,
      raw: greenhouse.position,
      latest: entriesOf(greenhouse, carried)
    };
    paramsRef.current.selectGreenhouse(id);
  }, []);

  const dragTo = useCallback((dx: number, dy: number) => {
    const session = sessionRef.current;
    if (!session) return;
    const { greenhouse, carried } = session;
    session.raw = { x: session.raw.x + dx, y: session.raw.y + dy };
    const { position } = applySnap(
      greenhouseToPlacement({ ...greenhouse, position: session.raw }),
      [],
      {
        enabled: false,
        gridSpacing: paramsRef.current.gridSnapEnabled
          ? GRID_SPACING_CM
          : undefined
      }
    );
    const moved = translateCarried(
      carried,
      position.x - greenhouse.position.x,
      position.y - greenhouse.position.y
    );
    session.latest = entriesOf({ ...greenhouse, position }, moved);
    paramsRef.current.placeMany(session.latest);
  }, []);

  const endDrag = useCallback(() => {
    const session = sessionRef.current;
    sessionRef.current = null;
    if (!session) return;
    const from = entriesOf(session.greenhouse, session.carried);
    const moves = toMoves(from, session.latest);
    if (hasMoved(moves)) {
      paramsRef.current.pushHistory({ type: 'move-group', moves });
    }
  }, []);

  const rotate = useCallback(
    (delta: number, id?: string) => {
      const { placedGreenhouses, placedBeds, selectedGreenhouseId } =
        paramsRef.current;
      const greenhouse = placedGreenhouses.find(
        (item) => item.id === (id ?? selectedGreenhouseId)
      );
      if (!greenhouse) return;
      const carried = bedsToTurn(
        gestureRef.current,
        greenhouse,
        placedBeds,
        placedGreenhouses
      );
      const turned = rotateCarried(carried, greenhouse.position, delta);
      const from = entriesOf(greenhouse, carried);
      const to = entriesOf(
        { ...greenhouse, rotation: greenhouse.rotation + delta },
        turned
      );
      gestureRef.current = gestureAfterTurn(
        greenhouse.id,
        carried,
        placedBeds,
        placedGreenhouses,
        to
      );
      commit(toMoves(from, to));
    },
    [commit]
  );

  const unplace = useCallback(() => {
    const { selectedGreenhouseId, currentPlacement, selectGreenhouse } =
      paramsRef.current;
    if (!selectedGreenhouseId) return;
    const from = currentPlacement(selectedGreenhouseId);
    commit([
      {
        id: selectedGreenhouseId,
        from,
        to: { position: null, rotation: from.rotation }
      }
    ]);
    selectGreenhouse(null);
  }, [commit]);

  const place = useCallback(
    (id: string, visibleViewBox?: string) => {
      const current = paramsRef.current;
      const meta = current.greenhouseMetas.get(id);
      if (!meta) return;
      const from = current.currentPlacement(id);
      const position = findGreenhousePlacement({
        width: meta.width,
        height: meta.height,
        rotation: from.rotation,
        visibleViewBox: visibleViewBox ?? current.viewBox,
        beds: current.placedBeds,
        greenhouses: current.placedGreenhouses
      });
      if (!position) {
        toast.showToast({
          message: t('bed.layout.greenhouse.no_room', { name: meta.name }),
          variant: 'warning'
        });
        return;
      }
      commit([{ id, from, to: { position, rotation: from.rotation } }]);
      current.selectGreenhouse(id);
    },
    [commit, toast]
  );

  const surfaceTap = useCallback((point: Point) => {
    const { placedGreenhouses, selectGreenhouse } = paramsRef.current;
    const hit = findBedAtPoint(
      placedGreenhouses.map((item) => ({
        ...item,
        shape: { kind: 'rectangle' as const }
      })),
      point
    );
    selectGreenhouse(hit?.id ?? null);
  }, []);

  return { startDrag, dragTo, endDrag, rotate, unplace, place, surfaceTap };
}
