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
}

export interface PlacementEntry {
  readonly id: string;
  readonly placement: DraftPlacement;
}

export function serverPlacementLookup(
  layout: LocationLayoutResponse
): GetServerPlacement {
  const placements = new Map<string, DraftPlacement>(
    [...layout.placedBeds, ...layout.unplacedBeds, ...layout.greenhouses].map(
      (item) => [item.id, { position: item.position, rotation: item.rotation }]
    )
  );
  return (id) => placements.get(id) ?? { position: null, rotation: 0 };
}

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
  getServerPlacement: GetServerPlacement
): LayoutDraft {
  const [placements, setPlacements] = useState<
    ReadonlyMap<string, DraftPlacement>
  >(new Map());

  const update = useCallback(
    (id: string, next: (current: DraftPlacement) => DraftPlacement) => {
      setPlacements((prev) => {
        const current = prev.get(id) ?? getServerPlacement(id);
        const draft = new Map(prev);
        withPlacement(draft, id, next(current), getServerPlacement(id));
        return draft;
      });
    },
    [getServerPlacement]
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
    [getServerPlacement]
  );

  const discard = useCallback(() => {
    setPlacements(new Map());
  }, []);

  const markSaved = useCallback(() => {
    setPlacements(new Map());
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
      markSaved
    }),
    [
      placements,
      moveBed,
      rotateBed,
      placeBed,
      unplaceBed,
      placeMany,
      discard,
      markSaved
    ]
  );
}
