import type { KeyboardEvent } from 'react';

import type { BedAction } from './bedActionItems';
import { matchesShortcut } from './shortcuts/shortcutMatching';

type FocusMove = (current: number, count: number) => number;

const FOCUS_MOVES: Readonly<Record<string, FocusMove>> = {
  ArrowDown: (current, count) => (current + 1) % count,
  ArrowUp: (current, count) => (current - 1 + count) % count,
  Home: () => 0,
  End: (_, count) => count - 1
};

function menuItems(menu: HTMLElement | null): HTMLElement[] {
  if (!menu) return [];
  return Array.from(menu.querySelectorAll<HTMLElement>('[role^="menuitem"]'));
}

export function focusFirstMenuItem(menu: HTMLElement | null): void {
  menuItems(menu)[0]?.focus();
}

export interface MenuShortcuts {
  readonly actions: readonly BedAction[];
  readonly isDisabled: boolean;
}

function runMatchingAction(
  event: KeyboardEvent<HTMLElement>,
  { actions, isDisabled }: MenuShortcuts,
  close: (returnFocus: boolean) => void
): void {
  const action = actions.find(
    ({ shortcut }) => shortcut && matchesShortcut(event, shortcut)
  );
  if (!action) return;
  event.preventDefault();
  if (isDisabled || action.disabledReason !== undefined) return;
  close(true);
  action.onSelect?.();
}

export function handleBedActionsMenuKeyDown(
  event: KeyboardEvent<HTMLElement>,
  menu: HTMLElement | null,
  close: (returnFocus: boolean) => void,
  shortcuts?: MenuShortcuts
): void {
  event.stopPropagation();
  if (event.key === 'Tab') {
    close(false);
    return;
  }
  const move = FOCUS_MOVES[event.key];
  if (!move) {
    if (shortcuts) runMatchingAction(event, shortcuts, close);
    return;
  }
  const items = menuItems(menu);
  if (items.length === 0) return;
  event.preventDefault();
  const current = items.indexOf(document.activeElement as HTMLElement);
  items[move(Math.max(current, 0), items.length)]?.focus();
}
