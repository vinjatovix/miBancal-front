import { useRef } from 'react';

import type { ViewportCoordinates } from '../../../../components/beds/layout/utils/viewportTransition';
import type { BedViewportState } from '../../../../components/beds/visualizer/hooks/useBedViewport';

export interface UseTransplantViewParams {
  readonly viewport: Pick<
    BedViewportState,
    'zoom' | 'panX' | 'panY' | 'animateTo'
  >;
  readonly onFitToView: (bedIds: readonly string[]) => void;
}

export function useTransplantView({
  viewport,
  onFitToView
}: UseTransplantViewParams) {
  const { zoom, panX, panY, animateTo } = viewport;
  const previousRef = useRef<ViewportCoordinates | null>(null);

  const begin = () => {
    previousRef.current = null;
  };

  const frame = (bedId: string) => {
    previousRef.current ??= { zoom, panX, panY };
    onFitToView([bedId]);
  };

  const restore = () => {
    const previous = previousRef.current;
    if (!previous) return;
    previousRef.current = null;
    animateTo(previous);
  };

  return { begin, frame, restore };
}

export type TransplantView = ReturnType<typeof useTransplantView>;
