import { fireEvent, screen } from '@testing-library/react';

import { layoutCanvas } from './layoutCursorPreviewPage';
import { namedButton, type openInteractionPage } from './layoutInteractionPage';

type User = Awaited<ReturnType<typeof openInteractionPage>>['user'];

interface KeyPress {
  readonly key: string;
  readonly ctrlKey?: boolean;
}

interface ShortcutAction {
  readonly name: string;
  readonly clickButton: (user: User) => Promise<void>;
  readonly keys: readonly KeyPress[];
  readonly hasHappened: () => boolean;
}

const UUID = /[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}/g;
const REACT_ID = /_r_\w+?_/g;

export function planMarkup(): string {
  return layoutCanvas().innerHTML.replace(UUID, 'id').replace(REACT_ID, 'id');
}

export function isDialogOpen(text: RegExp): boolean {
  return [...document.querySelectorAll('[aria-modal="true"]')].some((dialog) =>
    text.test(dialog.textContent)
  );
}

export function pepperCropCount(): number {
  return screen.queryAllByRole('button', { name: /^Pimiento en/ }).length;
}

export function withButton(name: string | RegExp) {
  return (user: User) => user.click(namedButton(name));
}

export function strokeLine(): Element | null {
  return layoutCanvas().querySelector('.bed-brush-preview-layer__directrix');
}

export function pressKey(
  key: string,
  init: KeyboardEventInit = {},
  target: Element = document.body
): boolean {
  return fireEvent.keyDown(target, { key, ...init });
}

export function waysToTrigger(actions: readonly ShortcutAction[]) {
  return actions.flatMap(({ name, clickButton, keys, hasHappened }) => [
    { name, way: 'its button', trigger: clickButton, hasHappened },
    ...keys.map(({ key, ctrlKey = false }) => ({
      name,
      way: ctrlKey ? `Ctrl+${key}` : key,
      trigger: async () => {
        pressKey(key, { ctrlKey });
      },
      hasHappened
    }))
  ]);
}
