import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type RefObject
} from 'react';

import { useEscapeLayer } from '../../../../shared/hooks/useEscapeLayer';
import { isModalDialogOpen } from '../../../../shared/utils/modalDialog';

export interface CanvasDisplayState {
  readonly isFullscreen: boolean;
  readonly supportsNativeFullscreen: boolean;
  readonly enterFullscreen: () => void;
  readonly exitFullscreen: () => void;
  readonly toggleFullscreen: () => void;
}

function detectNativeFullscreenSupport(): boolean {
  if (typeof document === 'undefined') return false;
  return typeof document.documentElement.requestFullscreen === 'function';
}

function isPopupOpen(): boolean {
  return (
    document.querySelector('[aria-haspopup][aria-expanded="true"]') !== null
  );
}

export function useLayoutFullscreen(
  targetRef: RefObject<HTMLElement | null>,
  isGestureActive = false
): CanvasDisplayState {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const supportsNativeFullscreen = detectNativeFullscreenSupport();
  const isFullscreenRef = useRef(isFullscreen);
  useEffect(() => {
    isFullscreenRef.current = isFullscreen;
  });

  const enterFullscreen = useCallback(() => {
    setIsFullscreen(true);
    const element = targetRef.current;
    if (element) {
      element.scrollTop = 0;
    }
    if (
      supportsNativeFullscreen &&
      element &&
      typeof element.requestFullscreen === 'function' &&
      document.fullscreenElement === null
    ) {
      void element.requestFullscreen().catch(() => undefined);
    }
  }, [supportsNativeFullscreen, targetRef]);

  const exitFullscreen = useCallback(() => {
    setIsFullscreen(false);
    if (targetRef.current) {
      targetRef.current.scrollTop = 0;
    }
    if (
      typeof document !== 'undefined' &&
      document.fullscreenElement !== null &&
      typeof document.exitFullscreen === 'function'
    ) {
      void document.exitFullscreen().catch(() => undefined);
    }
  }, [targetRef]);

  const toggleFullscreen = useCallback(() => {
    if (isFullscreenRef.current) {
      exitFullscreen();
    } else {
      enterFullscreen();
    }
  }, [enterFullscreen, exitFullscreen]);

  useEscapeLayer(isFullscreen, () => {
    if (isGestureActive || isPopupOpen()) return false;
    const isBehindDialog = isModalDialogOpen();
    exitFullscreen();
    return !isBehindDialog;
  });

  useEffect(() => {
    if (typeof document === 'undefined') return;

    const handleFullscreenChange = (): void => {
      if (document.fullscreenElement === null && isFullscreenRef.current) {
        setIsFullscreen(false);
        if (targetRef.current) {
          targetRef.current.scrollTop = 0;
        }
      }
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () =>
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, [targetRef]);

  return {
    isFullscreen,
    supportsNativeFullscreen,
    enterFullscreen,
    exitFullscreen,
    toggleFullscreen
  };
}
