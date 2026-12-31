import { fireEvent, waitFor, within } from '@testing-library/react';

import { detailsCard, type GardenPage } from './cropDetailsPage';
import { expectEditable } from './cropFieldLocks';
import { chooseOrigin, ORIGIN_NAMES, originOption } from './cropOriginField';

export const PLANTED_LABEL = 'Día en que se plantó';

export function markBox(): HTMLElement {
  return originOption(ORIGIN_NAMES.boughtSeedling);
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
  await waitFor(() => expectEditable(markBox()));
  await chooseOrigin(user, ORIGIN_NAMES.boughtSeedling);
}

export async function clearMark({ user }: GardenPage): Promise<void> {
  await waitFor(() => expectEditable(originOption(ORIGIN_NAMES.other)));
  await chooseOrigin(user, ORIGIN_NAMES.other);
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
