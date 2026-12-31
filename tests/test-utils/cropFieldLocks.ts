import { expect } from 'vitest';

export const SAVING_LOCK = {
  reason: 'Espera a que se guarde el plano',
  keepsFocus: true
} as const;

export const LOADING_LOCK = {
  reason: 'Cargando los datos del cultivo…',
  keepsFocus: false
} as const;

function isReadOnly(control: HTMLElement): boolean {
  return (
    control.hasAttribute('readonly') ||
    control.getAttribute('aria-disabled') === 'true'
  );
}

export function expectReadOnly(control: HTMLElement): void {
  expect(control).toBeEnabled();
  expect(isReadOnly(control)).toBe(true);
}

export function expectEditable(control: HTMLElement): void {
  expect(control).toBeEnabled();
  expect(isReadOnly(control)).toBe(false);
}
