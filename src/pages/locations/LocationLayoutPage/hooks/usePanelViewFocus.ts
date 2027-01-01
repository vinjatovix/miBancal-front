import {
  useLayoutEffect,
  useRef,
  type FocusEventHandler,
  type RefObject
} from 'react';

import {
  PLANTING_PANEL_VIEWS,
  type PlantingPanelView
} from './plantingPanelView';

interface PanelFocusTargets {
  readonly placing: RefObject<HTMLElement | null>;
  readonly tabs: RefObject<HTMLElement | null>;
}

interface PanelFocusHandlers {
  readonly onFocus: FocusEventHandler;
  readonly onBlur: FocusEventHandler;
}

export function usePanelViewFocus(
  view: PlantingPanelView,
  targets: PanelFocusTargets
): PanelFocusHandlers {
  const shownView = useRef(view);
  const focusedElement = useRef<Element | null>(null);

  useLayoutEffect(() => {
    if (shownView.current === view) {
      if (!focusedElement.current?.isConnected) focusedElement.current = null;
      return;
    }
    shownView.current = view;
    const hadFocus = focusedElement.current !== null;
    focusedElement.current = null;
    if (!hadFocus || view === PLANTING_PANEL_VIEWS.details) return;
    targets[view].current?.focus();
  }, [view, targets]);

  return {
    onFocus: ({ target }) => {
      focusedElement.current = target;
    },
    onBlur: () => {
      focusedElement.current = null;
    }
  };
}
