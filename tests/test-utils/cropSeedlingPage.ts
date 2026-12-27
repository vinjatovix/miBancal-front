import { fireEvent, waitFor, within } from '@testing-library/react';
import { expect } from 'vitest';

import { detailsCard, type GardenPage } from './cropDetailsPage';

export const PLANTED_LABEL = 'Día en que se plantó';

export function markBox(): HTMLElement {
  return within(detailsCard()).getByRole('checkbox', {
    name: 'Plantón de vivero'
  });
}

export function plantedField(): HTMLElement {
  return within(detailsCard()).getByLabelText(PLANTED_LABEL);
}

export function queryPlantedField(): HTMLElement | null {
  return within(detailsCard()).queryByLabelText(PLANTED_LABEL);
}

export function estimatedBox(): HTMLElement {
  return within(detailsCard()).getByRole('checkbox', {
    name: 'La fecha de siembra es estimada'
  });
}

export async function clickMark({ user }: GardenPage): Promise<void> {
  await waitFor(() => expect(markBox()).toBeEnabled());
  await user.click(markBox());
}

export function changePlantedDay(day: string): void {
  fireEvent.change(plantedField(), { target: { value: day } });
}

export async function markPlantedOn(
  page: GardenPage,
  day: string
): Promise<void> {
  await clickMark(page);
  changePlantedDay(day);
}
