import { screen, within } from '@testing-library/react';
import { vi } from 'vitest';

import { getBedList } from '../../src/services/beds.service';
import { transplantPlantInstances } from '../../src/services/plantInstances.service';
import type { LocationLayoutResponse } from '../../src/types/Location/LocationLayout';
import { buildBed } from '../fixtures/beds/buildBed';
import { buildInteractionGarden } from '../fixtures/locations/buildInteractionGarden';
import {
  namedButton,
  openInteractionPage,
  tapAt,
  TOOL_NAMES
} from './layoutInteractionPage';

type Page = Awaited<ReturnType<typeof openInteractionPage>>;

export const DESTINATION_POINT = { x: 230, y: 80 };

function serveDestinations(layout: LocationLayoutResponse): void {
  const beds = layout.placedBeds.map(({ id, name, bedType, position }) =>
    buildBed({
      id,
      name,
      bedType,
      locationId: 'loc-1',
      location: { id: 'loc-1', name: 'Huerto de casa' },
      position
    })
  );
  const elsewhere = buildBed({
    id: 'bed-elsewhere',
    name: 'Terraza',
    locationId: 'loc-2',
    location: { id: 'loc-2', name: 'Huerto de la playa' },
    position: { x: 0, y: 0 }
  });
  vi.mocked(getBedList).mockResolvedValue([...beds, elsewhere]);
}

interface TransplantRoute {
  readonly source: RegExp;
  readonly destination: RegExp;
  readonly layout?: LocationLayoutResponse;
}

export const PEPPER_TO_SEEDBED: TransplantRoute = {
  source: /^Pimiento/,
  destination: /^Semillero/
};

export const PEPPER_TO_OTHER_LOCATION: TransplantRoute = {
  source: /^Pimiento/,
  destination: /^Terraza/
};

export const HOLE_TO_GROUND: TransplantRoute = {
  source: /^Golpe de 2 semillas/,
  destination: /^Suelo/
};

export async function chooseTransplant(
  prepare: (page: Page) => Promise<void> = async () => undefined,
  {
    source,
    destination,
    layout = buildInteractionGarden()
  }: TransplantRoute = PEPPER_TO_SEEDBED
) {
  serveDestinations(layout);
  const page = await openInteractionPage({ layout });
  await prepare(page);
  await page.user.click(namedButton(TOOL_NAMES.select));
  await page.user.click(namedButton(source));
  await page.user.click(namedButton('Trasplantar'));
  const dialog = await screen.findByRole('dialog');
  await page.user.click(
    await within(dialog).findByRole('radio', { name: destination })
  );
  return { ...page, dialog };
}

export async function placeTransplant(
  prepare?: (page: Page) => Promise<void>,
  route?: TransplantRoute
) {
  const page = await chooseTransplant(prepare, route);
  await page.user.click(
    within(page.dialog).getByRole('button', { name: 'Colocar en el plano' })
  );
  return page;
}

export async function submitTransplant(
  prepare?: (page: Page) => Promise<void>
) {
  vi.mocked(transplantPlantInstances).mockReturnValue(
    new Promise(() => undefined)
  );
  const page = await placeTransplant(prepare);
  tapAt(DESTINATION_POINT);
  await page.user.click(namedButton('Confirmar trasplante'));
  return page;
}

export function transplantBar(): HTMLElement | null {
  return screen.queryByRole('toolbar', {
    name: 'Colocar el trasplante en Semillero'
  });
}
