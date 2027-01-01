import { useEffect, useRef, type RefObject } from 'react';

import type { BedViewportState } from '../../visualizer/hooks/useBedViewport';
import { WHEEL_MOTIONS, wheelMotion } from '../utils/wheelMotion';

const SAFARI_PINCH_EVENTS = {
  start: 'gesturestart',
  change: 'gesturechange'
} as const;

interface SafariPinchEvent extends Event {
  readonly scale: number;
  readonly clientX: number;
  readonly clientY: number;
}

export interface UseWheelNavigationParams {
  readonly rootRef: RefObject<HTMLElement | null>;
  readonly svgRef: RefObject<SVGSVGElement | null>;
  readonly viewport: Pick<
    BedViewportState,
    'panByPixels' | 'zoomAtPoint' | 'isDragging'
  >;
  readonly isGestureActive: boolean;
  readonly onNavigate: () => void;
}

function isInsideMenu({ target }: Event): boolean {
  return target instanceof Element && target.closest('[role="menu"]') !== null;
}

function hasTouchScreen(): boolean {
  return navigator.maxTouchPoints > 0;
}

export function useWheelNavigation({
  rootRef,
  svgRef,
  viewport,
  isGestureActive,
  onNavigate
}: UseWheelNavigationParams): void {
  const navigate = (
    move: (svg: SVGSVGElement, view: typeof viewport) => void
  ): void => {
    const svg = svgRef.current;
    if (!svg || isGestureActive || viewport.isDragging) return;
    move(svg, viewport);
    onNavigate();
  };
  const navigateRef = useRef(navigate);

  useEffect(() => {
    navigateRef.current = navigate;
  });

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    let previousScale = 1;

    const handleWheel = (event: WheelEvent): void => {
      if (isInsideMenu(event)) return;
      event.preventDefault();
      if (event.buttons !== 0) return;
      const motion = wheelMotion(event, root.clientHeight);
      navigateRef.current((svg, view) => {
        if (motion.kind === WHEEL_MOTIONS.pan)
          view.panByPixels(svg, motion.dx, motion.dy);
        else view.zoomAtPoint(svg, motion.factor, event.clientX, event.clientY);
      });
    };

    const handlePinchStart = (event: Event): void => {
      if (hasTouchScreen() || isInsideMenu(event)) return;
      event.preventDefault();
      previousScale = 1;
    };

    const handlePinchChange = (event: Event): void => {
      if (hasTouchScreen() || isInsideMenu(event)) return;
      event.preventDefault();
      const { scale, clientX, clientY } = event as SafariPinchEvent;
      if (scale <= 0) return;
      const factor = scale / previousScale;
      previousScale = scale;
      navigateRef.current((svg, view) =>
        view.zoomAtPoint(svg, factor, clientX, clientY)
      );
    };

    const options = { passive: false };
    root.addEventListener('wheel', handleWheel, options);
    root.addEventListener(SAFARI_PINCH_EVENTS.start, handlePinchStart, options);
    root.addEventListener(
      SAFARI_PINCH_EVENTS.change,
      handlePinchChange,
      options
    );
    return () => {
      root.removeEventListener('wheel', handleWheel);
      root.removeEventListener(SAFARI_PINCH_EVENTS.start, handlePinchStart);
      root.removeEventListener(SAFARI_PINCH_EVENTS.change, handlePinchChange);
    };
  }, [rootRef]);
}
