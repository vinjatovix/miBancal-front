import { useCallback, useEffect, useRef } from 'react';

import type { ResolvedGreenhouse } from '../../../../components/beds/layout/utils/layoutTypes';
import { isBoxInsideViewBox } from '../../../../shared/utils/bedDuplication/viewBoxVisibility';
import { footprintAabb } from '../../../../shared/utils/bedShape/footprintOverlap';
import { greenhouseFootprint } from '../../../../shared/utils/greenhouse/greenhousePlacement';

export function useFrameWhenPlaced(
  placedGreenhouses: readonly ResolvedGreenhouse[],
  visibleViewBox: string,
  onFitToView: (ids: readonly string[]) => void
): (id: string) => void {
  const pendingRef = useRef<string | null>(null);
  const visibleRef = useRef(visibleViewBox);
  useEffect(() => {
    visibleRef.current = visibleViewBox;
  });

  useEffect(() => {
    const pending = pendingRef.current;
    const placed = placedGreenhouses.find((item) => item.id === pending);
    if (!placed) return;
    pendingRef.current = null;
    const box = footprintAabb(greenhouseFootprint(placed));
    if (!isBoxInsideViewBox(box, visibleRef.current)) onFitToView([placed.id]);
  }, [placedGreenhouses, onFitToView]);

  return useCallback((id: string) => {
    pendingRef.current = id;
  }, []);
}
