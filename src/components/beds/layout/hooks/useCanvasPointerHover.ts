import { useCallback, useEffect, useRef, type PointerEvent } from 'react';

import type { PointerHover } from '../../../../types/PlantInstance/brushSelectionTypes';
import type { BedViewportState } from '../../visualizer/hooks/useBedViewport';
import type { Point } from '../utils/layoutGeometry';

export type HoverPointerEvent = Pick<
  PointerEvent<Element>,
  'clientX' | 'clientY' | 'pointerType' | 'buttons'
>;

export type HoverViewport = Pick<BedViewportState, 'zoom' | 'panX' | 'panY'>;

export interface CanvasPointerHover {
  readonly track: (event: HoverPointerEvent) => void;
  readonly release: (event: HoverPointerEvent) => void;
  readonly leave: () => void;
}

export function useCanvasPointerHover(
  viewport: HoverViewport,
  clientToGlobal: (clientX: number, clientY: number) => Point | null,
  onHover: ((hover: PointerHover | null) => void) | undefined
): CanvasPointerHover {
  const clientToGlobalRef = useRef(clientToGlobal);
  const onHoverRef = useRef(onHover);
  const lastClientRef = useRef<Point | null>(null);

  useEffect(() => {
    clientToGlobalRef.current = clientToGlobal;
    onHoverRef.current = onHover;
  });

  const emit = useCallback((client: Point) => {
    const handler = onHoverRef.current;
    if (!handler) return;
    const global = clientToGlobalRef.current(client.x, client.y);
    if (!global) return;
    lastClientRef.current = client;
    handler({ global });
  }, []);

  const leave = useCallback(() => {
    lastClientRef.current = null;
    onHoverRef.current?.(null);
  }, []);

  const track = useCallback(
    (event: HoverPointerEvent) => {
      if (event.pointerType === 'touch' || event.buttons !== 0) {
        leave();
        return;
      }
      emit({ x: event.clientX, y: event.clientY });
    },
    [emit, leave]
  );

  const release = useCallback(
    (event: HoverPointerEvent) => {
      if (event.pointerType === 'touch') return;
      emit({ x: event.clientX, y: event.clientY });
    },
    [emit]
  );

  const { zoom, panX, panY } = viewport;
  useEffect(() => {
    if (lastClientRef.current) emit(lastClientRef.current);
  }, [zoom, panX, panY, emit]);

  return { track, release, leave };
}
