import { onlineManager } from '@tanstack/react-query';
import { act, screen, waitFor, within } from '@testing-library/react';
import { expect, vi } from 'vitest';

import { getLocationLayout } from '../../src/services/locations.service';
import {
  batchPlacePlantInstances,
  batchUpdatePlantInstances
} from '../../src/services/plantInstances.service';
import type { PlantInstanceResponse } from '../../src/types/PlantInstance/PlantInstance';
import { GARDEN_IDS } from '../fixtures/locations/buildInteractionGarden';
import {
  saveChanges,
  selectCrops,
  TOMATO_NAME,
  type GardenPage
} from './cropDetailsPage';
import { cardField, FIELD_LABELS, PEPPER_WITH_TEXTS } from './cropTextsPage';
import { namedButton, TOOL_NAMES } from './layoutInteractionPage';
import { sowBasil } from './planChangeWays';

type DataChange = Partial<
  Pick<
    PlantInstanceResponse,
    | 'sownAt'
    | 'boughtSeedling'
    | 'seedLotId'
    | 'variety'
    | 'notes'
    | 'germinatedAt'
  >
>;

export const VERSION_ELSEWHERE = 5;

const NO_NETWORK = new TypeError('Failed to fetch');
const PLAN_OUTDATED =
  'No hemos podido actualizar el plano. Tus cambios siguen aquí';

const NOTES_WITNESS = {
  label: FIELD_LABELS.notes,
  data: { notes: PEPPER_WITH_TEXTS.notes }
};
const VARIETY_WITNESS = {
  label: FIELD_LABELS.variety,
  data: { variety: PEPPER_WITH_TEXTS.variety }
};

export function reconnect(): void {
  act(() => {
    onlineManager.setOnline(false);
    onlineManager.setOnline(true);
  });
}

export function changeOnServer(
  { server }: GardenPage,
  change: DataChange
): void {
  const saved = server.get(GARDEN_IDS.tomato);
  if (!saved) throw new Error('The tomato is not in the garden');
  server.set(GARDEN_IDS.tomato, {
    ...saved,
    ...change,
    version: VERSION_ELSEWHERE
  });
}

export async function reloadWithTomatoChange(
  page: GardenPage,
  change: DataChange
): Promise<void> {
  const { label, data } = 'notes' in change ? VARIETY_WITNESS : NOTES_WITNESS;
  changeOnServer(page, { ...data, ...change });
  reconnect();
  await waitFor(() => {
    expect(cardField(label)).toHaveValue(Object.values(data)[0]);
    expect(cardField(label)).toBeEnabled();
  });
}

const LOST_NOTICE =
  /^Se ha descartado tu corrección porque el dato cambió en otro sitio\. /;

export function lostNotices(): readonly string[] {
  const notices = screen.queryByRole('region', {
    name: 'Notificaciones del sistema'
  });
  if (!notices) return [];
  return within(notices)
    .queryAllByText(LOST_NOTICE)
    .map(({ textContent }) => (textContent ?? '').replace(LOST_NOTICE, ''));
}

export async function saveTomatoWithoutReload(page: GardenPage): Promise<void> {
  vi.mocked(batchPlacePlantInstances).mockRejectedValueOnce(NO_NETWORK);
  vi.mocked(getLocationLayout).mockRejectedValueOnce(NO_NETWORK);
  await saveChanges(page);
  await screen.findByText(PLAN_OUTDATED);
  vi.mocked(batchUpdatePlantInstances).mockClear();
}

export async function sowBasilBesideTomato(page: GardenPage): Promise<void> {
  await page.user.click(namedButton(TOOL_NAMES.brush));
  await sowBasil(page.user);
  await selectCrops(page, TOMATO_NAME);
}
