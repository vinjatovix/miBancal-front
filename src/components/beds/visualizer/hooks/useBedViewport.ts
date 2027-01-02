import { useCallback, useRef, useState, type PointerEvent } from 'react';

import { calculateFitBounds } from '../../layout/utils/layoutGeometry';
import { DEFAULT_MAX_ZOOM } from '../../layout/utils/layoutScreenProjection';
import {
  animateViewportTransition,
  type ViewportCoordinates
} from '../../layout/utils/viewportTransition';

const MIN_ZOOM = 0.25;
const DEFAULT_ZOOM = 1.0;
export const ZOOM_FACTOR = 1.25;

export type ViewportPointer = Pick<
  PointerEvent<SVGSVGElement>,
  'pointerId' | 'clientX' | 'clientY' | 'isPrimary' | 'currentTarget'
>;

export interface BedViewportState {
  readonly zoom: number;
  readonly panX: number;
  readonly panY: number;
  readonly isDragging: boolean;
  readonly zoomPercent: number;
  readonly zoomIn: () => void;
  readonly zoomOut: () => void;
  readonly resetZoom: () => void;
  readonly fitToBounds: (
    bounds: {
      readonly minX: number;
      readonly minY: number;
      readonly maxX: number;
      readonly maxY: number;
    },
    viewBox: string,
    fillFactor?: number
  ) => void;
  readonly panBy: (dx: number, dy: number) => void;
  readonly animateTo: (
    target: ViewportCoordinates,
    durationMs?: number
  ) => void;
  readonly onPointerDown: (e: ViewportPointer) => void;
  readonly onPointerMove: (e: PointerEvent<SVGSVGElement>) => void;
  readonly onPointerUp: (e: PointerEvent<SVGSVGElement>) => void;
  readonly panByPixels: (svg: SVGSVGElement, dx: number, dy: number) => void;
  readonly zoomAtPoint: (
    svg: SVGSVGElement,
    factor: number,
    clientX: number,
    clientY: number
  ) => void;
  readonly setMaxZoom: (maxZoom: number) => void;
}

interface ViewState {
  readonly zoom: number;
  readonly panX: number;
  readonly panY: number;
}

const INITIAL_VIEW: ViewState = { zoom: DEFAULT_ZOOM, panX: 0, panY: 0 };

function zoomAboutFocus(
  view: ViewState,
  nextZoom: number,
  focusX = 0,
  focusY = 0
): ViewState {
  if (nextZoom === view.zoom) return view;
  const ratio = nextZoom / view.zoom;
  return {
    zoom: nextZoom,
    panX: Number((focusX * (1 - ratio) + view.panX * ratio).toFixed(2)),
    panY: Number((focusY * (1 - ratio) + view.panY * ratio).toFixed(2))
  };
}

function unitsPerPixel(scale: number | undefined): number {
  return scale ? 1 / scale : 1;
}

function pixelsToPlanUnits(
  svg: SVGSVGElement,
  dx: number,
  dy: number
): { readonly x: number; readonly y: number } {
  const ctm = svg.getScreenCTM?.();
  return { x: dx * unitsPerPixel(ctm?.a), y: dy * unitsPerPixel(ctm?.d) };
}

function focusInPlanUnits(
  svg: SVGSVGElement,
  clientX: number,
  clientY: number
): { readonly x: number; readonly y: number } {
  const rect = svg.getBoundingClientRect();
  return pixelsToPlanUnits(
    svg,
    clientX - (rect.left + rect.width / 2),
    clientY - (rect.top + rect.height / 2)
  );
}

export function useBedViewport(): BedViewportState {
  const [view, setView] = useState<ViewState>(INITIAL_VIEW);
  const { zoom, panX, panY } = view;
  const [maxZoom, setMaxZoom] = useState(DEFAULT_MAX_ZOOM);
  const [isDragging, setIsDragging] = useState(false);

  const cancelAnimationRef = useRef<(() => void) | null>(null);
  const dragStartRef = useRef<{
    readonly x: number;
    readonly y: number;
  } | null>(null);
  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(
    new Map()
  );
  const initialPinchDistanceRef = useRef<number | null>(null);
  const pinchMidpointRef = useRef<{ x: number; y: number } | null>(null);

  const cancelActiveAnimation = useCallback(() => {
    if (cancelAnimationRef.current) {
      cancelAnimationRef.current();
      cancelAnimationRef.current = null;
    }
  }, []);

  const zoomIn = useCallback(() => {
    cancelActiveAnimation();
    setView((prev) =>
      zoomAboutFocus(
        prev,
        Math.min(maxZoom, Number((prev.zoom * ZOOM_FACTOR).toFixed(4)))
      )
    );
  }, [cancelActiveAnimation, maxZoom]);

  const limitZoom = useCallback((next: number) => {
    setMaxZoom(next);
    setView((prev) => zoomAboutFocus(prev, Math.min(prev.zoom, next)));
  }, []);

  const zoomOut = useCallback(() => {
    cancelActiveAnimation();
    setView((prev) =>
      zoomAboutFocus(
        prev,
        Math.max(MIN_ZOOM, Number((prev.zoom / ZOOM_FACTOR).toFixed(4)))
      )
    );
  }, [cancelActiveAnimation]);

  const resetZoom = useCallback(() => {
    cancelActiveAnimation();
    setView(INITIAL_VIEW);
  }, [cancelActiveAnimation]);

  const animateTo = useCallback(
    (target: ViewportCoordinates, durationMs?: number) => {
      cancelActiveAnimation();
      cancelAnimationRef.current = animateViewportTransition(
        { zoom, panX, panY },
        target,
        {
          durationMs,
          onUpdate: (coords) => {
            setView({
              zoom: coords.zoom,
              panX: coords.panX,
              panY: coords.panY
            });
          },
          onComplete: () => {
            cancelAnimationRef.current = null;
          }
        }
      );
    },
    [zoom, panX, panY, cancelActiveAnimation]
  );

  const fitToBounds = useCallback(
    (
      bounds: {
        readonly minX: number;
        readonly minY: number;
        readonly maxX: number;
        readonly maxY: number;
      },
      viewBox: string,
      fillFactor = 0.85
    ) => {
      cancelActiveAnimation();
      const next = calculateFitBounds(bounds, viewBox, fillFactor);
      if (next === null) return;
      setView({ zoom: next.zoom, panX: next.panX, panY: next.panY });
    },
    [cancelActiveAnimation]
  );

  const panBy = useCallback((dx: number, dy: number) => {
    setView((prev) => ({
      zoom: prev.zoom,
      panX: prev.panX + dx,
      panY: prev.panY + dy
    }));
  }, []);

  const panByPixels = useCallback(
    (svg: SVGSVGElement, dx: number, dy: number) => {
      cancelActiveAnimation();
      const { x, y } = pixelsToPlanUnits(svg, dx, dy);
      panBy(x, y);
    },
    [cancelActiveAnimation, panBy]
  );

  const zoomAtPoint = useCallback(
    (svg: SVGSVGElement, factor: number, clientX: number, clientY: number) => {
      cancelActiveAnimation();
      const focus = focusInPlanUnits(svg, clientX, clientY);
      setView((prev) => {
        const nextZoom = Math.min(
          maxZoom,
          Math.max(MIN_ZOOM, Number((prev.zoom * factor).toFixed(4)))
        );
        return zoomAboutFocus(prev, nextZoom, focus.x, focus.y);
      });
    },
    [cancelActiveAnimation, maxZoom]
  );

  const forgetStalePointers = useCallback(() => {
    activePointersRef.current.clear();
    initialPinchDistanceRef.current = null;
    pinchMidpointRef.current = null;
  }, []);

  const onPointerDown = useCallback(
    (e: ViewportPointer) => {
      cancelActiveAnimation();
      if (e.isPrimary) forgetStalePointers();
      e.currentTarget.setPointerCapture(e.pointerId);
      activePointersRef.current.set(e.pointerId, {
        x: e.clientX,
        y: e.clientY
      });

      if (activePointersRef.current.size === 2) {
        const [p1, p2] = Array.from(activePointersRef.current.values());
        initialPinchDistanceRef.current = Math.hypot(p1.x - p2.x, p1.y - p2.y);
        pinchMidpointRef.current = {
          x: (p1.x + p2.x) / 2,
          y: (p1.y + p2.y) / 2
        };
        dragStartRef.current = null;
        return;
      }

      dragStartRef.current = { x: e.clientX, y: e.clientY };
      setIsDragging(true);
    },
    [cancelActiveAnimation, forgetStalePointers]
  );

  const handlePinchMove = useCallback(
    (e: PointerEvent<SVGSVGElement>): boolean => {
      const initialDistance = initialPinchDistanceRef.current;
      if (activePointersRef.current.size !== 2 || !initialDistance) {
        return false;
      }
      const [p1, p2] = Array.from(activePointersRef.current.values());
      const currentDistance = Math.hypot(p1.x - p2.x, p1.y - p2.y);
      const ratio = currentDistance / initialDistance;
      initialPinchDistanceRef.current = currentDistance;

      const midX = (p1.x + p2.x) / 2;
      const midY = (p1.y + p2.y) / 2;
      const previousMidpoint = pinchMidpointRef.current ?? { x: midX, y: midY };
      pinchMidpointRef.current = { x: midX, y: midY };

      const svg = e.currentTarget;
      const pan = pixelsToPlanUnits(
        svg,
        midX - previousMidpoint.x,
        midY - previousMidpoint.y
      );
      const focus = focusInPlanUnits(
        svg,
        previousMidpoint.x,
        previousMidpoint.y
      );

      setView((prev) => {
        const nextZoom = Math.min(
          maxZoom,
          Math.max(MIN_ZOOM, Number((prev.zoom * ratio).toFixed(4)))
        );
        const zoomed = zoomAboutFocus(prev, nextZoom, focus.x, focus.y);
        return {
          zoom: zoomed.zoom,
          panX: Number((zoomed.panX + pan.x).toFixed(2)),
          panY: Number((zoomed.panY + pan.y).toFixed(2))
        };
      });
      return true;
    },
    [maxZoom]
  );

  const onPointerMove = useCallback(
    (e: PointerEvent<SVGSVGElement>) => {
      activePointersRef.current.set(e.pointerId, {
        x: e.clientX,
        y: e.clientY
      });

      if (handlePinchMove(e)) return;

      if (!dragStartRef.current) return;
      const dxScreen = e.clientX - dragStartRef.current.x;
      const dyScreen = e.clientY - dragStartRef.current.y;
      dragStartRef.current = { x: e.clientX, y: e.clientY };
      const { x, y } = pixelsToPlanUnits(e.currentTarget, dxScreen, dyScreen);
      panBy(x, y);
    },
    [handlePinchMove, panBy]
  );

  const onPointerUp = useCallback((e: PointerEvent<SVGSVGElement>) => {
    if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    activePointersRef.current.delete(e.pointerId);
    if (activePointersRef.current.size < 2) {
      initialPinchDistanceRef.current = null;
      pinchMidpointRef.current = null;
    }
    dragStartRef.current = null;
    setIsDragging(false);
  }, []);

  return {
    zoom,
    panX,
    panY,
    isDragging,
    zoomPercent: Math.round(zoom * 100),
    zoomIn,
    zoomOut,
    resetZoom,
    fitToBounds,
    panBy,
    animateTo,
    onPointerDown,
    onPointerMove,
    onPointerUp,
    panByPixels,
    zoomAtPoint,
    setMaxZoom: limitZoom
  };
}
