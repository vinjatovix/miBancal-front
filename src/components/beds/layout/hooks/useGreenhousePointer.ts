import { useCallback, useEffect, useRef, type PointerEvent } from 'react';

import { pixelToCm } from '../utils/layoutGeometry';
import {
  moveThresholdForPointerType,
  pointerKind
} from '../utils/pointerThreshold';

export const GREENHOUSE_LONG_PRESS_MS = 300;

export interface UseGreenhousePointerParams {
  readonly pxPerCm: number;
  readonly isLocked?: boolean;
  readonly onSelect: (id: string) => void;
  readonly onDragStart: (id: string, pointerType: string) => void;
  readonly onDragMove: (dxCm: number, dyCm: number) => void;
  readonly onDragEnd: () => void;
}

export interface GreenhousePointerHandlers {
  readonly onPointerDown: (id: string, event: PointerEvent<SVGElement>) => void;
  readonly onPointerMove: (event: PointerEvent<SVGElement>) => void;
  readonly onPointerUp: (event: PointerEvent<SVGElement>) => void;
  readonly onPointerCancel: (event: PointerEvent<SVGElement>) => void;
}

interface Press {
  readonly id: string;
  readonly startX: number;
  readonly startY: number;
  readonly pointerType: string;
  lastX: number;
  lastY: number;
  armed: boolean;
  dragging: boolean;
}

export function useGreenhousePointer(
  params: UseGreenhousePointerParams
): GreenhousePointerHandlers {
  const paramsRef = useRef(params);
  useEffect(() => {
    paramsRef.current = params;
  });
  const pressRef = useRef<Press | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimer = useCallback(() => {
    if (timerRef.current === null) return;
    clearTimeout(timerRef.current);
    timerRef.current = null;
  }, []);

  useEffect(() => clearTimer, [clearTimer]);

  const { isLocked = false } = params;
  useEffect(() => {
    if (!isLocked) return;
    pressRef.current = null;
    clearTimer();
  }, [isLocked, clearTimer]);

  const onPointerDown = useCallback(
    (id: string, event: PointerEvent<SVGElement>) => {
      if (pointerKind(event.pointerType) === 'mouse' && event.button > 0) {
        return;
      }
      event.stopPropagation();
      if (paramsRef.current.isLocked) return;
      paramsRef.current.onSelect(id);
      event.currentTarget.setPointerCapture?.(event.pointerId);
      const press: Press = {
        id,
        startX: event.clientX,
        startY: event.clientY,
        lastX: event.clientX,
        lastY: event.clientY,
        pointerType: event.pointerType,
        armed: pointerKind(event.pointerType) === 'mouse',
        dragging: false
      };
      pressRef.current = press;
      clearTimer();
      if (press.armed) return;
      timerRef.current = setTimeout(() => {
        timerRef.current = null;
        press.armed = true;
      }, GREENHOUSE_LONG_PRESS_MS);
    },
    [clearTimer]
  );

  const onPointerMove = useCallback((event: PointerEvent<SVGElement>) => {
    const press = pressRef.current;
    if (!press?.armed) return;
    const { onDragStart, onDragMove, pxPerCm } = paramsRef.current;
    if (!press.dragging) {
      const moved = Math.hypot(
        event.clientX - press.startX,
        event.clientY - press.startY
      );
      if (moved <= moveThresholdForPointerType(press.pointerType)) return;
      press.dragging = true;
      press.lastX = press.startX;
      press.lastY = press.startY;
      onDragStart(press.id, press.pointerType);
    }
    onDragMove(
      pixelToCm(event.clientX - press.lastX, pxPerCm),
      pixelToCm(event.clientY - press.lastY, pxPerCm)
    );
    press.lastX = event.clientX;
    press.lastY = event.clientY;
  }, []);

  const finish = useCallback(
    (event: PointerEvent<SVGElement>) => {
      const press = pressRef.current;
      pressRef.current = null;
      clearTimer();
      if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
      if (press?.dragging) paramsRef.current.onDragEnd();
    },
    [clearTimer]
  );

  return {
    onPointerDown,
    onPointerMove,
    onPointerUp: finish,
    onPointerCancel: finish
  };
}
