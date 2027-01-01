import { fireEvent, waitFor, within } from '@testing-library/react';

import { detailsCard, SAVED_PEPPER, SAVED_TOMATO } from './cropDetailsPage';
import { expectEditable } from './cropFieldLocks';

export const FIELD_LABELS = {
  lot: 'Lote de semillas',
  nursery: 'Vivero',
  variety: 'Variedad',
  notes: 'Notas'
} as const;

export type FieldLabel = (typeof FIELD_LABELS)[keyof typeof FIELD_LABELS];

export const TOMATO_WITH_TEXTS = {
  ...SAVED_TOMATO,
  variety: 'Raf',
  notes: 'Junto al muro'
};

export const PEPPER_WITH_TEXTS = {
  ...SAVED_PEPPER,
  variety: 'Italiano',
  notes: 'Riego doble'
};

export function cardField(label: FieldLabel): HTMLElement {
  return within(detailsCard()).getByLabelText(label);
}

export async function loadedCardField(label: FieldLabel): Promise<HTMLElement> {
  await waitFor(() => expectEditable(cardField(label)));
  return cardField(label);
}

export async function changeCardField(
  label: FieldLabel,
  value: string
): Promise<void> {
  fireEvent.change(await loadedCardField(label), { target: { value } });
}
