import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type RefObject
} from 'react';

import { focusFirstMenuItem } from '../../../../components/beds/layout/bedActionsMenuKeyboard';
import { useCloseOnLock } from '../../../../components/beds/layout/hooks/useCloseOnLock';
import { useCloseOnOutsidePress } from '../../../../components/beds/layout/hooks/useCloseOnOutsidePress';
import { useEscapeLayer } from '../../../../shared/hooks/useEscapeLayer';

interface MenuPositionStyle extends CSSProperties {
  readonly '--add-menu-top'?: string;
  readonly '--add-menu-right'?: string;
}

export interface TopBarMenu {
  readonly isOpen: boolean;
  readonly style: CSSProperties;
  readonly rootRef: RefObject<HTMLDivElement | null>;
  readonly dropdownRef: RefObject<HTMLDivElement | null>;
  readonly menuRef: RefObject<HTMLDivElement | null>;
  readonly close: (returnFocus: boolean) => void;
  readonly toggle: () => void;
  readonly onTriggerKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => void;
}

const MENU_GAP_PX = 4;
const MIN_VIEWPORT_MARGIN_PX = 8;

function rightInsideViewport(triggerRight: number, menuWidth: number): number {
  const alignedWithTrigger = window.innerWidth - triggerRight;
  const largestRight = window.innerWidth - menuWidth - MIN_VIEWPORT_MARGIN_PX;
  return Math.max(
    MIN_VIEWPORT_MARGIN_PX,
    Math.min(alignedWithTrigger, largestRight)
  );
}

interface TopBarMenuOptions {
  readonly staysOpenOnLock?: boolean;
}

export function useTopBarMenu(
  triggerRef: RefObject<HTMLButtonElement | null>,
  { staysOpenOnLock = false }: TopBarMenuOptions = {}
): TopBarMenu {
  const [isOpen, setIsOpen] = useState(false);
  const [style, setStyle] = useState<MenuPositionStyle>({});
  const rootRef = useRef<HTMLDivElement | null>(null);
  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const close = useCallback(
    (returnFocus: boolean) => {
      setIsOpen(false);
      if (returnFocus) {
        triggerRef.current?.focus();
      }
    },
    [triggerRef]
  );

  const closeOnOutsidePress = useCallback(() => close(false), [close]);
  useCloseOnOutsidePress(rootRef, isOpen, closeOnOutsidePress);

  useCloseOnLock(menuRef, isOpen && !staysOpenOnLock, close);

  useEscapeLayer(isOpen, () => {
    close(true);
    return true;
  });

  useLayoutEffect(() => {
    triggerRef.current =
      rootRef.current?.querySelector<HTMLButtonElement>('button') ?? null;
    return () => {
      triggerRef.current = null;
    };
  }, [triggerRef]);

  useLayoutEffect(() => {
    if (!isOpen || !triggerRef.current || !dropdownRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    setStyle({
      '--add-menu-top': `${rect.bottom + MENU_GAP_PX}px`,
      '--add-menu-right': `${rightInsideViewport(rect.right, dropdownRef.current.offsetWidth)}px`
    });
  }, [isOpen, triggerRef]);

  useEffect(() => {
    if (isOpen) focusFirstMenuItem(menuRef.current);
  }, [isOpen]);

  return {
    isOpen,
    style,
    rootRef,
    dropdownRef,
    menuRef,
    close,
    toggle: () => setIsOpen((previous) => !previous),
    onTriggerKeyDown: (event) => {
      if (event.key !== 'ArrowDown') return;
      event.preventDefault();
      setIsOpen(true);
    }
  };
}
