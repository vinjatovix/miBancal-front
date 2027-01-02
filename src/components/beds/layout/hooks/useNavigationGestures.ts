import {
  useMemo,
  useRef,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent
} from 'react';

import type { BedViewportState } from '../../visualizer/hooks/useBedViewport';
import { matchesShortcut } from '../shortcuts/shortcutMatching';
import { LAYOUT_SHORTCUT_IDS } from '../shortcuts/shortcutVocabulary';
import {
  focusedMoveDirection,
  focusedTurnDirection
} from '../utils/focusedItemKeys';

export interface UseNavigationGesturesParams {
  readonly isViewOnly: boolean;
  readonly viewport: Pick<
    BedViewportState,
    'onPointerDown' | 'onPointerMove' | 'onPointerUp'
  >;
  readonly onPress: () => void;
  readonly onSecondFinger: () => void;
}

export interface NavigationGestureHandlers {
  readonly onPointerDownCapture: (event: PointerEvent<SVGSVGElement>) => void;
  readonly onPointerMoveCapture: (event: PointerEvent<SVGSVGElement>) => void;
  readonly onPointerUpCapture: (event: PointerEvent<SVGSVGElement>) => void;
  readonly onPointerCancelCapture: (event: PointerEvent<SVGSVGElement>) => void;
  readonly onClickCapture: (event: MouseEvent<SVGSVGElement>) => void;
  readonly onKeyDownCapture: (event: KeyboardEvent<SVGSVGElement>) => void;
}

type FirstFinger = Pick<
  PointerEvent<SVGSVGElement>,
  'pointerId' | 'clientX' | 'clientY'
>;

function fingerOf({
  pointerId,
  clientX,
  clientY
}: PointerEvent<SVGSVGElement>): FirstFinger {
  return { pointerId, clientX, clientY };
}

const PRESS_KEYS: ReadonlySet<string> = new Set(['Enter', ' ']);

function isPlanItemKey(event: KeyboardEvent): boolean {
  return (
    PRESS_KEYS.has(event.key) ||
    focusedMoveDirection(event) !== null ||
    focusedTurnDirection(event) !== 0 ||
    matchesShortcut(event, LAYOUT_SHORTCUT_IDS.rotateFocusedGreenhouse)
  );
}

export function useNavigationGestures({
  isViewOnly,
  viewport,
  onPress,
  onSecondFinger
}: UseNavigationGesturesParams): NavigationGestureHandlers {
  const { onPointerDown, onPointerMove, onPointerUp } = viewport;
  const pointersRef = useRef(new Set<number>());
  const firstFingerRef = useRef<FirstFinger | null>(null);
  const isClickFromViewRef = useRef(false);

  return useMemo(() => {
    const startsPinch = (event: PointerEvent<SVGSVGElement>): boolean => {
      if (event.pointerType !== 'touch') return false;
      const first = event.isPrimary ? null : firstFingerRef.current;
      if (first === null || first.pointerId === event.pointerId) {
        firstFingerRef.current = fingerOf(event);
        return false;
      }
      onSecondFinger();
      pointersRef.current.add(first.pointerId);
      const { currentTarget } = event;
      onPointerDown({ ...first, currentTarget, isPrimary: true });
      return true;
    };
    const forgetFinger = ({ pointerId }: PointerEvent<SVGSVGElement>) => {
      if (firstFingerRef.current?.pointerId === pointerId) {
        firstFingerRef.current = null;
      }
    };
    const finish = (event: PointerEvent<SVGSVGElement>): boolean => {
      if (!pointersRef.current.delete(event.pointerId)) return false;
      event.stopPropagation();
      onPointerUp(event);
      return true;
    };
    return {
      onPointerDownCapture: (event) => {
        if (event.isPrimary) pointersRef.current.clear();
        isClickFromViewRef.current = false;
        const isNavigating = isViewOnly || pointersRef.current.size > 0;
        if (!isNavigating && !startsPinch(event)) return;
        event.stopPropagation();
        pointersRef.current.add(event.pointerId);
        onPress();
        onPointerDown(event);
      },
      onPointerMoveCapture: (event) => {
        if (firstFingerRef.current?.pointerId === event.pointerId) {
          firstFingerRef.current = fingerOf(event);
        }
        if (!pointersRef.current.has(event.pointerId)) return;
        event.stopPropagation();
        onPointerMove(event);
      },
      onPointerUpCapture: (event) => {
        forgetFinger(event);
        if (finish(event)) isClickFromViewRef.current = true;
      },
      onPointerCancelCapture: (event) => {
        forgetFinger(event);
        finish(event);
      },
      onClickCapture: (event) => {
        if (!isViewOnly && !isClickFromViewRef.current) return;
        isClickFromViewRef.current = false;
        event.stopPropagation();
      },
      onKeyDownCapture: (event) => {
        if (!isViewOnly || !isPlanItemKey(event)) return;
        event.preventDefault();
        event.stopPropagation();
      }
    };
  }, [
    isViewOnly,
    onPress,
    onSecondFinger,
    onPointerDown,
    onPointerMove,
    onPointerUp
  ]);
}
