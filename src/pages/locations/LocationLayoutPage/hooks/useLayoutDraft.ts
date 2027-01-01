import { useCallback, useMemo, useState } from 'react';

import type {
  DraftPlacement,
  ResolvedBed
} from '../../../../components/beds/layout/utils/layoutTypes';
import type {
  BedPosition,
  LocationLayoutResponse
} from '../../../../types/Location/LocationLayout';
import { normalizeRotation, samePlacement } from './placementEquality';

export type GetServerPlacement = (id: string) => DraftPlacement;

export interface LayoutDraft {
  readonly placements: ReadonlyMap<string, DraftPlacement>;
  readonly dirty: boolean;
  readonly moveBed: (id: string, position: BedPosition) => void;
  readonly rotateBed: (id: string, rotation: number) => void;
  readonly placeBed: (id: string, placement: DraftPlacement) => void;
  readonly unplaceBed: (id: string) => void;
  readonly placeMany: (entries: readonly PlacementEntry[]) => void;
  readonly discard: () => void;
  readonly markSaved: () => void;
  readonly rebase: (rebasePlacements: RebasePlacements) => void;
}

export type RebasePlacements = (
  placements: ReadonlyMap<string, DraftPlacement>
) => ReadonlyMap<string, DraftPlacement>;

export interface PlacementEntry {
  readonly id: string;
  readonly placement: DraftPlacement;
}

function layoutItems(layout: LocationLayoutResponse) {
  return [...layout.placedBeds, ...layout.unplacedBeds, ...layout.greenhouses];
}

export function layoutItemLookup(
  layout: LocationLayoutResponse
): (id: string) => boolean {
  const ids = new Set(layoutItems(layout).map(({ id }) => id));
  return (id) => ids.has(id);
}

export function serverPlacementLookup(
  layout: LocationLayoutResponse
): GetServerPlacement {
  const placements = new Map<string, DraftPlacement>(
    layoutItems(layout).map(({ id, position, rotation }) => [
      id,
      { position, rotation }
    ])
  );
  return (id) => placements.get(id) ?? { position: null, rotation: 0 };
}

export function pendingPlacements(
  placements: ReadonlyMap<string, DraftPlacement>,
  layout: LocationLayoutResponse
): ReadonlyMap<string, DraftPlacement> {
  const serverPlacement = serverPlacementLookup(layout);
  const exists = layoutItemLookup(layout);
  return new Map(
    [...placements].filter(
      ([id, placement]) =>
        exists(id) && !samePlacement(placement, serverPlacement(id))
    )
  );
}

const EVERY_ITEM = (): boolean => true;

function withPlacement(
  draft: Map<string, DraftPlacement>,
  id: string,
  placement: DraftPlacement,
  server: DraftPlacement
): void {
  if (samePlacement(placement, server)) {
    draft.delete(id);
    return;
  }
  draft.set(id, placement);
}

export function resolvePlacement(
  bed: ResolvedBed,
  draft: ReadonlyMap<string, DraftPlacement>
): DraftPlacement {
  return (
    draft.get(bed.id) ?? { position: bed.position, rotation: bed.rotation }
  );
}

export function useLayoutDraft(
  getServerPlacement: GetServerPlacement,
  exists: (id: string) => boolean = EVERY_ITEM
): LayoutDraft {
  const [placements, setPlacements] = useState<
    ReadonlyMap<string, DraftPlacement>
  >(new Map());

  const update = useCallback(
    (id: string, next: (current: DraftPlacement) => DraftPlacement) => {
      if (!exists(id)) return;
      setPlacements((prev) => {
        const current = prev.get(id) ?? getServerPlacement(id);
        const draft = new Map(prev);
        withPlacement(draft, id, next(current), getServerPlacement(id));
        return draft;
      });
    },
    [getServerPlacement, exists]
  );

  const moveBed = useCallback(
    (id: string, position: BedPosition) => {
      update(id, (current) => ({ ...current, position }));
    },
    [update]
  );

  const rotateBed = useCallback(
    (id: string, rotation: number) => {
      update(id, (current) => ({
        ...current,
        rotation: normalizeRotation(rotation)
      }));
    },
    [update]
  );

  const placeBed = useCallback(
    (id: string, placement: DraftPlacement) => {
      update(id, () => ({
        position: placement.position,
        rotation: normalizeRotation(placement.rotation)
      }));
    },
    [update]
  );

  const unplaceBed = useCallback(
    (id: string) => {
      update(id, (current) => ({ ...current, position: null }));
    },
    [update]
  );

  const placeMany = useCallback(
    (entries: readonly PlacementEntry[]) => {
      setPlacements((prev) => {
        const draft = new Map(prev);
        for (const { id, placement } of entries) {
          if (!exists(id)) continue;
          withPlacement(
            draft,
            id,
            {
              position: placement.position,
              rotation: normalizeRotation(placement.rotation)
            },
            getServerPlacement(id)
          );
        }
        return draft;
      });
    },
    [getServerPlacement, exists]
  );

  const discard = useCallback(() => {
    setPlacements(new Map());
  }, []);

  const markSaved = useCallback(() => {
    setPlacements(new Map());
  }, []);

  const rebase = useCallback((rebasePlacements: RebasePlacements) => {
    setPlacements(rebasePlacements);
  }, []);

  return useMemo(
    () => ({
      placements,
      dirty: placements.size > 0,
      moveBed,
      rotateBed,
      placeBed,
      unplaceBed,
      placeMany,
      discard,
      markSaved,
      rebase
    }),
    [
      placements,
      moveBed,
      rotateBed,
      placeBed,
      unplaceBed,
      placeMany,
      discard,
      markSaved,
      rebase
    ]
  );
}
