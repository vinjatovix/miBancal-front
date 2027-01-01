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

export interface UseViewOnlyGesturesParams {
  readonly isViewOnly: boolean;
  readonly viewport: Pick<
    BedViewportState,
    'onPointerDown' | 'onPointerMove' | 'onPointerUp'
  >;
  readonly onPress: () => void;
}

export interface ViewOnlyGestureHandlers {
  readonly onPointerDownCapture: (event: PointerEvent<SVGSVGElement>) => void;
  readonly onPointerMoveCapture: (event: PointerEvent<SVGSVGElement>) => void;
  readonly onPointerUpCapture: (event: PointerEvent<SVGSVGElement>) => void;
  readonly onPointerCancelCapture: (event: PointerEvent<SVGSVGElement>) => void;
  readonly onClickCapture: (event: MouseEvent<SVGSVGElement>) => void;
  readonly onKeyDownCapture: (event: KeyboardEvent<SVGSVGElement>) => void;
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

export function useViewOnlyGestures({
  isViewOnly,
  viewport,
  onPress
}: UseViewOnlyGesturesParams): ViewOnlyGestureHandlers {
  const { onPointerDown, onPointerMove, onPointerUp } = viewport;
  const pointersRef = useRef(new Set<number>());
  const isClickFromViewRef = useRef(false);

  return useMemo(() => {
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
        if (!isViewOnly && pointersRef.current.size === 0) return;
        event.stopPropagation();
        pointersRef.current.add(event.pointerId);
        onPress();
        onPointerDown(event);
      },
      onPointerMoveCapture: (event) => {
        if (!pointersRef.current.has(event.pointerId)) return;
        event.stopPropagation();
        onPointerMove(event);
      },
      onPointerUpCapture: (event) => {
        if (finish(event)) isClickFromViewRef.current = true;
      },
      onPointerCancelCapture: (event) => {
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
  }, [isViewOnly, onPress, onPointerDown, onPointerMove, onPointerUp]);
}
