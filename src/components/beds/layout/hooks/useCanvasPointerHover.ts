import { useCallback, useEffect, useRef, type PointerEvent } from 'react';

import type { PointerHover } from '../../../../types/PlantInstance/brushSelectionTypes';
import type { CropPlacementItem } from '../../../../types/PlantInstance/plantPlacementTypes';
import type { BedViewportState } from '../../visualizer/hooks/useBedViewport';
import type { Point } from '../utils/layoutGeometry';

export type HoverPointerEvent = Pick<
  PointerEvent<Element>,
  'clientX' | 'clientY' | 'pointerType' | 'buttons' | 'target'
>;

export type HoverViewport = Pick<BedViewportState, 'zoom' | 'panX' | 'panY'>;

export type RenderedCrops =
  ReadonlyMap<string, readonly CropPlacementItem[]> | undefined;

export interface CanvasPointerHover {
  readonly track: (event: HoverPointerEvent) => void;
  readonly release: (event: HoverPointerEvent) => void;
  readonly leave: () => void;
}

const CROP_NODE_SELECTOR = '.location-placement-layer__node';

function isCropElement(target: EventTarget | null): boolean {
  return (
    target instanceof Element && target.closest(CROP_NODE_SELECTOR) !== null
  );
}

function elementAt(point: Point): Element | null {
  if (typeof document.elementFromPoint !== 'function') return null;
  return document.elementFromPoint(point.x, point.y);
}

export function useCanvasPointerHover(
  viewport: HoverViewport,
  clientToGlobal: (clientX: number, clientY: number) => Point | null,
  onHover: ((hover: PointerHover | null) => void) | undefined,
  renderedCrops: RenderedCrops
): CanvasPointerHover {
  const clientToGlobalRef = useRef(clientToGlobal);
  const onHoverRef = useRef(onHover);
  const lastClientRef = useRef<Point | null>(null);

  useEffect(() => {
    clientToGlobalRef.current = clientToGlobal;
    onHoverRef.current = onHover;
  });

  const emit = useCallback((client: Point, isOverCrop: boolean) => {
    const handler = onHoverRef.current;
    if (!handler) return;
    const global = clientToGlobalRef.current(client.x, client.y);
    if (!global) return;
    lastClientRef.current = client;
    handler({ global, isOverCrop });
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
      emit({ x: event.clientX, y: event.clientY }, isCropElement(event.target));
    },
    [emit, leave]
  );

  const release = useCallback(
    (event: HoverPointerEvent) => {
      if (event.pointerType === 'touch') return;
      emit({ x: event.clientX, y: event.clientY }, isCropElement(event.target));
    },
    [emit]
  );

  const { zoom, panX, panY } = viewport;
  useEffect(() => {
    const last = lastClientRef.current;
    if (!last) return;
    emit(last, isCropElement(elementAt(last)));
  }, [zoom, panX, panY, renderedCrops, emit]);

  return { track, release, leave };
}
