import { useCallback, useEffect, useRef } from 'react';

import {
  calculateFitBounds,
  unionAabb
} from '../../../../components/beds/layout/utils/layoutGeometry';
import type {
  ResolvedBed,
  ResolvedGreenhouse
} from '../../../../components/beds/layout/utils/layoutTypes';
import {
  bedAabb,
  footprintAabb
} from '../../../../shared/utils/bedShape/footprintOverlap';
import type { BedPlacement } from '../../../../shared/utils/bedShape/bedShapeTypes';
import {
  greenhouseFootprint,
  greenhouseToPlacement
} from '../../../../shared/utils/greenhouse/greenhousePlacement';
import { resolveFitBounds } from '../../../../components/beds/layout/utils/viewportFitTarget';
import type { BedViewportState } from '../../../../components/beds/visualizer/hooks/useBedViewport';

const FIT_TO_VIEW_PADDING = 0.85;
const INITIAL_FIT_PADDING = 0.9;

function framedItems(
  placedBeds: readonly ResolvedBed[],
  placedGreenhouses: readonly ResolvedGreenhouse[]
): readonly BedPlacement[] {
  return [...placedBeds, ...placedGreenhouses.map(greenhouseToPlacement)];
}

export function useLayoutFitToView(
  viewport: BedViewportState,
  placedBeds: readonly ResolvedBed[],
  viewBox: string,
  selectedBed: ResolvedBed | undefined,
  placedGreenhouses: readonly ResolvedGreenhouse[] = []
): (bedIds?: readonly string[]) => void {
  const handleFitToView = useCallback(
    (bedIds?: readonly string[]) => {
      const ids = Array.isArray(bedIds) ? bedIds : [];
      const focused = [
        ...placedBeds.filter((bed) => ids.includes(bed.id)).map(bedAabb),
        ...placedGreenhouses
          .filter((item) => ids.includes(item.id))
          .map((item) => footprintAabb(greenhouseFootprint(item)))
      ];
      const bounds =
        focused.length > 0
          ? unionAabb(focused)
          : resolveFitBounds(
              selectedBed ?? null,
              framedItems(placedBeds, placedGreenhouses)
            );
      const target = calculateFitBounds(bounds, viewBox, FIT_TO_VIEW_PADDING);
      if (target) viewport.animateTo(target);
    },
    [selectedBed, placedBeds, placedGreenhouses, viewBox, viewport]
  );

  const didInitialFitRef = useRef(false);
  useEffect(() => {
    if (didInitialFitRef.current) return;
    const bounds = resolveFitBounds(
      selectedBed ?? null,
      framedItems(placedBeds, placedGreenhouses)
    );
    if (!bounds) return;
    didInitialFitRef.current = true;
    viewport.fitToBounds(bounds, viewBox, INITIAL_FIT_PADDING);
  }, [placedBeds, placedGreenhouses, viewBox, selectedBed, viewport]);

  return handleFitToView;
}
