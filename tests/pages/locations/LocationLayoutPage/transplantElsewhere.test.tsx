import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import LocationLayoutPage from '../../../../src/pages/locations/LocationLayoutPage/LocationLayoutPage';
import { getLocationLayout } from '../../../../src/services/locations.service';
import { getBedList } from '../../../../src/services/beds.service';
import { transplantPlantInstances } from '../../../../src/services/plantInstances.service';
import { getPlantsByIds } from '../../../../src/services/plants.service';
import type { Bed, BedType } from '../../../../src/types/Bed/Bed';
import type { LayoutCrop } from '../../../../src/types/Location/LocationLayout';
import { VALID_TEST_TOKEN } from '../../../fixtures/auth/authFixtures';
import { buildBed } from '../../../fixtures/beds/buildBed';
import {
  buildLayoutCrop,
  buildLocationLayout,
  buildLocationLayoutSummary,
  buildPlacedBed
} from '../../../fixtures/locations/buildLocationLayout';
import { MODE_NAMES } from '../../../fixtures/layoutModeNames';
import {
  restorePointerCapture,
  stubPointerCapture
} from '../../../test-utils/pointerCapture';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';

vi.mock('../../../../src/services/locations.service', () => ({
  getLocationLayout: vi.fn(),
  getLocationList: vi.fn().mockResolvedValue({
    data: [],
    pagination: { page: 1, limit: 100, totalPages: 1, totalItems: 0 }
  }),
  updateLocation: vi.fn()
}));

vi.mock('../../../../src/services/beds.service', () => ({
  createBed: vi.fn(),
  deleteBed: vi.fn(),
  getBedForEdit: vi.fn(),
  getBedList: vi.fn(),
  updateBed: vi.fn()
}));

vi.mock('../../../../src/services/plants.service', () => ({
  getPlantsByIds: vi.fn(),
  getPlantList: vi.fn().mockResolvedValue({
    data: [],
    pagination: { page: 1, limit: 50, totalPages: 1, totalItems: 0 }
  })
}));

vi.mock(
  '../../../../src/services/plantInstances.service',
  async (importOriginal) => ({
    ...(await importOriginal<
      typeof import('../../../../src/services/plantInstances.service')
    >()),
    batchPlacePlantInstances: vi.fn().mockResolvedValue({ data: [] }),
    getAllPlantInstancesByBeds: vi.fn().mockResolvedValue({ data: [] }),
    batchRemovePlantInstances: vi.fn().mockResolvedValue(undefined),
    batchUpdatePlantInstances: vi.fn().mockResolvedValue({ data: [] }),
    transplantPlantInstances: vi.fn()
  })
);

vi.mock('../../../../src/services/plantRelations.service', () => ({
  getPlantRelationsForPlants: vi.fn().mockResolvedValue([])
}));

const mockedGetLocationLayout = vi.mocked(getLocationLayout);
const mockedGetPlantsByIds = vi.mocked(getPlantsByIds);
const mockedGetBedList = vi.mocked(getBedList);
const mockedTransplant = vi.mocked(transplantPlantInstances);

const HERE = 'loc-1';
const FAR = 'loc-2';
const SOURCE_ID = '22222222-2222-4222-8222-222222222221';
const NEAR_ID = '22222222-2222-4222-8222-222222222222';
const FAR_POT_ID = '22222222-2222-4222-8222-222222222223';
const FAR_TRAY_ID = '22222222-2222-4222-8222-222222222224';
const LETTUCE_ID = '44444444-4444-4444-8444-444444444441';

const lettuce = buildLayoutCrop({
  id: LETTUCE_ID,
  plantId: 'plant-1',
  position: { x: 20, y: 20 },
  version: 3,
  enteredAt: '2026-12-01'
});

function hereLayout(sourceCrops: readonly LayoutCrop[]) {
  return buildLocationLayout({
    location: buildLocationLayoutSummary({ id: HERE, name: 'Huerto de casa' }),
    placedBeds: [
      buildPlacedBed({
        id: SOURCE_ID,
        name: 'Semillero',
        bedType: 'seedbed',
        position: { x: 0, y: 0 },
        rotation: 0,
        crops: sourceCrops
      }),
      buildPlacedBed({
        id: NEAR_ID,
        name: 'Bancal grande',
        bedType: 'raised_bed',
        position: { x: 300, y: 0 },
        rotation: 0,
        crops: []
      })
    ],
    unplacedBeds: []
  });
}

function farLayout(potCrops: readonly LayoutCrop[]) {
  return buildLocationLayout({
    location: buildLocationLayoutSummary({ id: FAR, name: 'Azotea' }),
    placedBeds: [
      buildPlacedBed({
        id: FAR_POT_ID,
        name: 'Maceta lejana',
        bedType: 'container',
        position: { x: 0, y: 0 },
        rotation: 0,
        crops: potCrops
      })
    ],
    unplacedBeds: []
  });
}

function apiBed(
  id: string,
  name: string,
  bedType: BedType,
  location: { readonly id: string; readonly name: string },
  position: { x: number; y: number } | null
): Bed {
  return buildBed({
    id,
    name,
    bedType,
    locationId: location.id,
    location,
    position
  });
}

const HERE_LOCATION = { id: HERE, name: 'Huerto de casa' };
const FAR_LOCATION = { id: FAR, name: 'Azotea' };

const API_BEDS = [
  apiBed(SOURCE_ID, 'Semillero', 'seedbed', HERE_LOCATION, { x: 0, y: 0 }),
  apiBed(NEAR_ID, 'Bancal grande', 'raised_bed', HERE_LOCATION, {
    x: 300,
    y: 0
  }),
  apiBed(FAR_POT_ID, 'Maceta lejana', 'container', FAR_LOCATION, {
    x: 0,
    y: 0
  }),
  apiBed(FAR_TRAY_ID, 'Bandeja lejana', 'container', FAR_LOCATION, null)
];

interface Gardens {
  readonly source: readonly LayoutCrop[];
  readonly pot: readonly LayoutCrop[];
}

function serveGardens(gardens: Gardens): void {
  mockedGetLocationLayout.mockImplementation((id) =>
    Promise.resolve({
      layout: id === FAR ? farLayout(gardens.pot) : hereLayout(gardens.source),
      etag: '"1"'
    })
  );
}

function servePlants(): void {
  mockedGetPlantsByIds.mockImplementation((ids) =>
    Promise.resolve(
      new Map(
        ids.map((id) => [
          id,
          {
            id,
            identity: { name: { primary: 'Lechuga' } },
            traits: { spacingCm: { min: 20 } }
          }
        ])
      ) as Awaited<ReturnType<typeof getPlantsByIds>>
    )
  );
}

type User = ReturnType<typeof userEvent.setup>;

async function openDialog(): Promise<{ user: User; dialog: HTMLElement }> {
  renderWithProviders(<LocationLayoutPage />, {
    path: '/locations/:id/layout',
    route: `/locations/${HERE}/layout`,
    initialToken: VALID_TEST_TOKEN
  });
  const user = userEvent.setup();
  await user.click(
    await screen.findByRole('radio', { name: MODE_NAMES.plants })
  );
  await user.click(
    screen.getByRole('button', { name: /^Seleccionar y mover/ })
  );
  await user.click(await screen.findByRole('button', { name: /^Lechuga/ }));
  await user.click(screen.getByRole('button', { name: 'Trasplantar' }));
  const dialog = await screen.findByRole('dialog');
  await within(dialog).findByRole('radiogroup', { name: 'Bancal de destino' });
  return { user, dialog };
}

function destinations(dialog: HTMLElement): HTMLElement {
  return within(dialog).getByRole('radiogroup', { name: 'Bancal de destino' });
}

function groupNames(dialog: HTMLElement): readonly (string | null)[] {
  return within(destinations(dialog))
    .getAllByRole('group')
    .filter((group) => group.parentElement?.role === 'radiogroup')
    .map((group) => group.querySelector('legend')?.textContent ?? null);
}

const FAR_POT_OPTION = 'Maceta lejana · Azotea';

async function transplantFar(user: User, dialog: HTMLElement): Promise<void> {
  await user.click(within(dialog).getByRole('radio', { name: FAR_POT_OPTION }));
  await user.click(
    within(dialog).getByRole('button', { name: 'Dejar sin colocar' })
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 21, 10, 0));
  servePlants();
  serveGardens({ source: [lettuce], pot: [] });
  mockedGetBedList.mockResolvedValue(API_BEDS);
  stubPointerCapture();
});

afterEach(() => {
  restorePointerCapture();
  vi.useRealTimers();
});

describe('LocationLayoutPage - destinations in other locations', () => {
  it('groups the destinations by location with the current one first', async () => {
    const { dialog } = await openDialog();

    expect(groupNames(dialog)).toEqual(['Huerto de casa', 'Azotea']);
  });

  it('shows only the beds of a location found by its name', async () => {
    const { user, dialog } = await openDialog();

    await user.type(
      within(dialog).getByLabelText('Buscar bancal o ubicación'),
      'azo'
    );

    await waitFor(() => expect(groupNames(dialog)).toEqual(['Azotea']));
  });

  it('does not ask for a position in another location', async () => {
    const { user, dialog } = await openDialog();

    await user.click(
      within(dialog).getByRole('radio', { name: FAR_POT_OPTION })
    );

    expect(
      within(dialog).queryByRole('button', { name: 'Colocar en el plano' })
    ).not.toBeInTheDocument();
  });

  it('does not offer an unplaced bed of another location', async () => {
    const { dialog } = await openDialog();

    expect(
      within(dialog).queryByRole('radio', { name: /Bandeja lejana/ })
    ).not.toBeInTheDocument();
  });
});

describe('LocationLayoutPage - after a transplant to another location', () => {
  it('offers a link to the plan of the destination location', async () => {
    mockedTransplant.mockResolvedValue([]);
    const { user, dialog } = await openDialog();

    await transplantFar(user, dialog);

    const result = await screen.findByRole('dialog', {
      name: 'Trasplante hecho'
    });
    expect(
      within(result).getByRole('link', { name: 'Ir al plano de Azotea' })
    ).toHaveAttribute('href', `/locations/${FAR}/layout`);
    expect(mockedTransplant.mock.calls[0][0].items).toEqual([
      { id: LETTUCE_ID, version: 3, bedId: FAR_POT_ID }
    ]);
  });

  it('moves the focus to the selection bar when the result closes', async () => {
    mockedTransplant.mockResolvedValue([]);
    const { user, dialog } = await openDialog();
    await transplantFar(user, dialog);
    const result = await screen.findByRole('dialog', {
      name: 'Trasplante hecho'
    });

    await user.click(within(result).getByRole('button', { name: 'Cerrar' }));

    await waitFor(() =>
      expect(screen.getByRole('toolbar', { name: /acciones/i })).toHaveFocus()
    );
  });

  it('opens the plan of the destination location from the link', async () => {
    mockedTransplant.mockResolvedValue([]);
    const { user, dialog } = await openDialog();
    serveGardens({ source: [], pot: [{ ...lettuce, position: undefined }] });
    await transplantFar(user, dialog);
    const result = await screen.findByRole('dialog', {
      name: 'Trasplante hecho'
    });

    await user.click(
      within(result).getByRole('link', { name: 'Ir al plano de Azotea' })
    );

    expect(
      await screen.findByRole('heading', { name: 'Disposición de Azotea' })
    ).toBeInTheDocument();
    expect(mockedGetLocationLayout).toHaveBeenCalledWith(FAR);
  });

  it('removes the crop from the source plan after the reload', async () => {
    mockedTransplant.mockResolvedValue([]);
    const { user, dialog } = await openDialog();
    serveGardens({ source: [], pot: [] });

    await transplantFar(user, dialog);

    await waitFor(() =>
      expect(
        screen.queryByRole('button', { name: /^Lechuga/ })
      ).not.toBeInTheDocument()
    );
  });
});
