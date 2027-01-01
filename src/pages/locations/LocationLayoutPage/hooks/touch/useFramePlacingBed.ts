import { useEffect, useRef, type RefObject } from 'react';

import { calculateFitBounds } from '../../../../../components/beds/layout/utils/layoutGeometry';
import type { ResolvedBed } from '../../../../../components/beds/layout/utils/layoutTypes';
import { viewBoxFillingCanvas } from '../../../../../components/beds/layout/utils/viewBoxFillingCanvas';
import type { BedViewportState } from '../../../../../components/beds/visualizer/hooks/useBedViewport';
import useMediaQuery from '../../../../../shared/hooks/useMediaQuery';
import { bedAabb } from '../../../../../shared/utils/bedShape/footprintOverlap';

const PLACING_FILL = 0.92;

export interface UseFramePlacingBedParams {
  readonly bedId: string | null;
  readonly beds: readonly ResolvedBed[];
  readonly viewBox: string;
  readonly viewport: Pick<BedViewportState, 'animateTo'>;
  readonly canvasRef: RefObject<HTMLElement | null>;
  readonly isFullscreen: boolean;
}

export function useFramePlacingBed({
  bedId,
  beds,
  viewBox,
  viewport,
  canvasRef,
  isFullscreen
}: UseFramePlacingBedParams): void {
  const isLandscape = useMediaQuery('(orientation: landscape)');
  const frameRef = useRef<(id: string) => void>(() => undefined);

  useEffect(() => {
    frameRef.current = (id) => {
      const bed = beds.find((candidate) => candidate.id === id);
      const canvas = canvasRef.current;
      if (!bed || !canvas) return;
      const { clientWidth: width, clientHeight: height } = canvas;
      const target = calculateFitBounds(
        bedAabb(bed),
        viewBoxFillingCanvas(viewBox, { width, height }),
        PLACING_FILL
      );
      if (target) viewport.animateTo(target);
    };
  });

  useEffect(() => {
    if (bedId !== null) frameRef.current(bedId);
  }, [bedId, isLandscape, isFullscreen]);
}
