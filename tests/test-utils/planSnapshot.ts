import { screen } from '@testing-library/react';

import { layoutCanvas } from './layoutCursorPreviewPage';

const DIALOGS = '[role="dialog"], [role="alertdialog"]';
const PENDING_COUNT = /\((\d+)\)/;

function nameOf(element: Element): string {
  return element.getAttribute('aria-label') ?? element.textContent;
}

function transformOf(element: Element): string | null {
  return (
    element.getAttribute('transform') ??
    element.querySelector('g[transform]')?.getAttribute('transform') ??
    null
  );
}

function planItems(): readonly Element[] {
  return [...layoutCanvas().querySelectorAll('[role="button"]')];
}

function namesOf(name: RegExp): readonly string[] {
  return screen.queryAllByRole('button', { name, hidden: true }).map(nameOf);
}

export function planPositions() {
  return {
    placed: planItems().map((item) => [nameOf(item), transformOf(item)]),
    unplaced: [
      ...namesOf(/^Colocar .* en el plano$/),
      ...namesOf(/^Seleccionar (?!y mover)/)
    ]
  };
}

export function pendingCount(): number {
  const save = screen.getByRole('button', { name: /^Guardar cambios/ });
  return Number(PENDING_COUNT.exec(nameOf(save))?.[1] ?? 0);
}

export function planSnapshot() {
  return {
    ...planPositions(),
    selected: [
      ...document.querySelectorAll('[role="button"][aria-pressed="true"]')
    ].map(nameOf),
    marked: screen
      .queryAllByRole('button', {
        name: /^Seleccionar /,
        pressed: true,
        hidden: true
      })
      .map(nameOf),
    tool: screen
      .queryAllByRole('button', { name: /^Brochas de siembra/, pressed: true })
      .map(nameOf),
    mode: screen.queryAllByRole('radio', { checked: true }).map(nameOf),
    statuses: screen
      .queryAllByRole<HTMLSelectElement>('combobox', { name: /^Estado de/ })
      .map(({ value }) => value),
    heading: screen.queryAllByRole('spinbutton').map(nameOf),
    dialogs: document.querySelectorAll(DIALOGS).length
  };
}
