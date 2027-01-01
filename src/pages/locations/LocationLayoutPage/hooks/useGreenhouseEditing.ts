import { useCallback, useEffect, useRef } from 'react';

import {
  ITEM_KINDS,
  LAYOUT_MODES,
  type DraftPlacement,
  type GreenhouseMeta,
  type ResolvedBed,
  type ResolvedGreenhouse
} from '../../../../components/beds/layout/utils/layoutTypes';
import type { Point } from '../../../../components/beds/layout/utils/layoutGeometry';
import { findBedAtPoint } from '../../../../components/beds/layout/utils/plantPlacementGeometry';
import {
  snappedPosition,
  GRID_SPACING_CM
} from '../../../../components/beds/layout/utils/snapConfig';
import { t } from '../../../../i18n/core/t';
import { TOAST_VARIANTS } from '../../../../shared/toast/toastStore';
import { useToastActions } from '../../../../shared/toast/useToast';
import {
  capturedBeds,
  rotateCarried,
  translateCarried
} from '../../../../shared/utils/greenhouse/carryBeds';
import { findGreenhousePlacement } from '../../../../shared/utils/greenhouse/findGreenhousePlacement';
import { greenhouseToPlacement } from '../../../../shared/utils/greenhouse/greenhousePlacement';
import type { BedPosition } from '../../../../types/Location/LocationLayout';
import { ITEM_GESTURES } from './interaction/gestureTypes';
import { itemDragOf } from './interaction/interactionView';
import { restingState } from './interaction/layoutInteractionReducer';
import { INTERACTION_EVENTS } from './interaction/layoutInteractionTypes';
import {
  useSharedInteraction,
  type LayoutInteraction
} from './interaction/useLayoutInteraction';
import { entriesOf, hasMoved, toMoves } from './greenhouseMoves';
import {
  bedsToTurn,
  gestureAfterTurn,
  type RotationGesture
} from './rotationGesture';
import { usePlanLock } from './interaction/usePlanLock';
import { GREENHOUSE_SHAPE } from './layoutDraftOverlaps';
import type { PlacementEntry } from './useLayoutDraft';
import {
  EDIT_ACTIONS,
  type EditAction,
  type PlacementMove
} from './useLayoutEditHistory';

const POSITIONING = restingState(LAYOUT_MODES.position);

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
  readonly interaction?: LayoutInteraction;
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

export function useGreenhouseEditing(
  params: UseGreenhouseEditingParams
): GreenhouseEditing {
  const toast = useToastActions();
  const interaction = useSharedInteraction(params.interaction, POSITIONING);
  const { getState, dispatch } = interaction;
  const isLocked = usePlanLock(interaction);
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
    pushHistory({ type: EDIT_ACTIONS.moveGroup, moves });
  }, []);

  const startDrag = useCallback(
    (id: string) => {
      if (isLocked()) return;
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
      dispatch({
        type: INTERACTION_EVENTS.itemGestureStarted,
        item: { kind: ITEM_KINDS.greenhouse, id },
        gesture: {
          kind: ITEM_GESTURES.itemDrag,
          from: entriesOf(greenhouse, carried)
        }
      });
      paramsRef.current.selectGreenhouse(id);
    },
    [isLocked, dispatch]
  );

  const dragTo = useCallback(
    (dx: number, dy: number) => {
      const session = sessionRef.current;
      if (!session || !itemDragOf(getState(), ITEM_KINDS.greenhouse)) return;
      const { greenhouse, carried } = session;
      session.raw = { x: session.raw.x + dx, y: session.raw.y + dy };
      const position = snappedPosition(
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
    },
    [getState]
  );

  const endDrag = useCallback(() => {
    const session = sessionRef.current;
    sessionRef.current = null;
    const drag = itemDragOf(getState(), ITEM_KINDS.greenhouse);
    if (!session || !drag) return;
    dispatch({ type: INTERACTION_EVENTS.itemGestureEnded });
    const moves = toMoves(drag.from, session.latest);
    if (hasMoved(moves)) {
      paramsRef.current.pushHistory({ type: EDIT_ACTIONS.moveGroup, moves });
    }
  }, [getState, dispatch]);

  const rotate = useCallback(
    (delta: number, id?: string) => {
      if (isLocked()) return;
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
    [isLocked, commit]
  );

  const unplace = useCallback(() => {
    if (isLocked()) return;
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
  }, [isLocked, commit]);

  const place = useCallback(
    (id: string, visibleViewBox?: string) => {
      if (isLocked()) return;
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
          variant: TOAST_VARIANTS.warning
        });
        return;
      }
      commit([{ id, from, to: { position, rotation: from.rotation } }]);
      current.selectGreenhouse(id);
    },
    [isLocked, commit, toast]
  );

  const surfaceTap = useCallback((point: Point) => {
    const { placedGreenhouses, selectGreenhouse } = paramsRef.current;
    const hit = findBedAtPoint(
      placedGreenhouses.map((item) => ({ ...item, shape: GREENHOUSE_SHAPE })),
      point
    );
    selectGreenhouse(hit?.id ?? null);
  }, []);

  return { startDrag, dragTo, endDrag, rotate, unplace, place, surfaceTap };
}
