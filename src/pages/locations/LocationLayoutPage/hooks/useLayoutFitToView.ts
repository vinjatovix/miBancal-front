import { useCallback, useEffect, useRef } from 'react';

import {
  calculateFitBounds,
  unionAabb
} from '../../../../components/beds/layout/utils/layoutGeometry';
import type { ResolvedBed } from '../../../../components/beds/layout/utils/layoutTypes';
import { bedAabb } from '../../../../shared/utils/bedShape/footprintOverlap';
import { resolveFitBounds } from '../../../../components/beds/layout/utils/viewportFitTarget';
import type { BedViewportState } from '../../../../components/beds/visualizer/hooks/useBedViewport';

const FIT_TO_VIEW_PADDING = 0.85;
const INITIAL_FIT_PADDING = 0.9;

export function useLayoutFitToView(
  viewport: BedViewportState,
  placedBeds: readonly ResolvedBed[],
  viewBox: string,
  selectedBed: ResolvedBed | undefined
): (bedIds?: readonly string[]) => void {
  const handleFitToView = useCallback(
    (bedIds?: readonly string[]) => {
      const focused = Array.isArray(bedIds)
        ? placedBeds.filter((bed) => bedIds.includes(bed.id))
        : [];
      const bounds =
        focused.length > 0
          ? unionAabb(focused.map((bed) => bedAabb(bed)))
          : resolveFitBounds(selectedBed ?? null, placedBeds);
      const target = calculateFitBounds(bounds, viewBox, FIT_TO_VIEW_PADDING);
      if (target) viewport.animateTo(target);
    },
    [selectedBed, placedBeds, viewBox, viewport]
  );

  const didInitialFitRef = useRef(false);
  useEffect(() => {
    if (didInitialFitRef.current || placedBeds.length === 0) return;
    const bounds = resolveFitBounds(selectedBed ?? null, placedBeds);
    if (!bounds) return;
    didInitialFitRef.current = true;
    viewport.fitToBounds(bounds, viewBox, INITIAL_FIT_PADDING);
  }, [placedBeds, viewBox, selectedBed, viewport]);

  return handleFitToView;
}
