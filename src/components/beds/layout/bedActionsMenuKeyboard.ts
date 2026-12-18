import type { KeyboardEvent } from 'react';

type FocusMove = (current: number, count: number) => number;

const FOCUS_MOVES: Readonly<Record<string, FocusMove>> = {
  ArrowDown: (current, count) => (current + 1) % count,
  ArrowUp: (current, count) => (current - 1 + count) % count,
  Home: () => 0,
  End: (_, count) => count - 1
};

function menuItems(menu: HTMLElement | null): HTMLElement[] {
  if (!menu) return [];
  return Array.from(menu.querySelectorAll<HTMLElement>('[role="menuitem"]'));
}

export function focusFirstMenuItem(menu: HTMLElement | null): void {
  menuItems(menu)[0]?.focus();
}

export function handleBedActionsMenuKeyDown(
  event: KeyboardEvent<HTMLElement>,
  menu: HTMLElement | null,
  close: (returnFocus: boolean) => void
): void {
  event.stopPropagation();
  if (event.key === 'Escape') {
    event.preventDefault();
    close(true);
    return;
  }
  if (event.key === 'Tab') {
    close(false);
    return;
  }
  const move = FOCUS_MOVES[event.key];
  const items = menuItems(menu);
  if (!move || items.length === 0) return;
  event.preventDefault();
  const current = items.indexOf(document.activeElement as HTMLElement);
  items[move(Math.max(current, 0), items.length)]?.focus();
}
