import { act, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import userEvent from '@testing-library/user-event';

import { getBedList } from '../../../../src/services/beds.service';
import {
  getAnomalyOutlook,
  getLocationForEdit,
  getLocationLayout
} from '../../../../src/services/locations.service';
import { batchPlacePlantInstances } from '../../../../src/services/plantInstances.service';
import { getAllSeedLotsByPlant } from '../../../../src/services/seedLots.service';
import { ApiError } from '../../../../src/shared/errors/ApiError';
import {
  LOCATION_PERMISSIONS,
  type Location
} from '../../../../src/types/Location/Location';
import { GARDEN_IDS } from '../../../fixtures/locations/buildInteractionGarden';
import { buildLocation } from '../../../fixtures/locations/buildLocation';
import { MODE_NAMES } from '../../../fixtures/layoutModeNames';
import {
  dropPlantAt,
  endCatalogDrag,
  namedButton,
  openInteractionPage,
  restoreLayoutPage,
  savePlantingButton,
  selectPepper,
  showCatalog,
  startCatalogDrag,
  stubLayoutPage
} from '../../../test-utils/layoutInteractionPage';

vi.mock('../../../../src/services/locations.service', async () => {
  const mocks = await import('../../../test-utils/layoutServiceMocks');
  return {
    ...mocks.buildLocationsServiceMock(),
    getAnomalyOutlook: vi.fn(),
    getLocationForEdit: vi.fn()
  };
});

vi.mock('../../../../src/services/beds.service', async () => {
  const mocks = await import('../../../test-utils/layoutServiceMocks');
  return mocks.buildBedsServiceMock();
});

vi.mock('../../../../src/services/plants.service', async () => {
  const mocks = await import('../../../test-utils/layoutServiceMocks');
  return mocks.buildPlantsServiceMock();
});

vi.mock(
  '../../../../src/services/plantInstances.service',
  async (importOriginal) => {
    const mocks = await import('../../../test-utils/layoutServiceMocks');
    return {
      ...(await importOriginal<object>()),
      ...mocks.buildPlantInstancesServiceMock()
    };
  }
);

vi.mock('../../../../src/services/plantRelations.service', () => ({
  getPlantRelationsForPlants: vi.fn()
}));

vi.mock('../../../../src/services/seedLots.service', () => ({
  getAllSeedLotsByPlant: vi.fn().mockResolvedValue([])
}));

const OUTLOOK_TAB = 'Plagas y enfermedades';
const BED_MENU = /^Acciones del bancal/;
const SHARED = {
  permission: LOCATION_PERMISSIONS.editor,
  ownerUsername: 'lucia'
};

function serveDetail(overrides: Partial<Location>) {
  vi.mocked(getLocationForEdit).mockResolvedValue({
    location: buildLocation({ id: 'loc-1', ...overrides }),
    etag: '"1"'
  });
}

async function openHelp() {
  await userEvent.setup().click(namedButton('Atajos de teclado'));
  return screen.findByRole('dialog', {
    name: 'Atajos de teclado del diseñador'
  });
}

beforeEach(stubLayoutPage);

afterEach(() => {
  vi.unstubAllGlobals();
  restoreLayoutPage();
});

describe('plan of a shared location', () => {
  it.each([
    ['the owner', {}],
    ['an editor', SHARED]
  ])('offers %s the outlook and its shortcuts', async (_who, detail) => {
    serveDetail(detail);
    await openInteractionPage({ mode: MODE_NAMES.plants });

    expect(screen.getByRole('tab', { name: OUTLOOK_TAB })).toBeVisible();
    const help = within(await openHelp());
    expect(help.getByText('Crear recordatorio')).toBeVisible();
    expect(help.getAllByText('Ver plagas y enfermedades')).toHaveLength(2);
  });

  it('offers the reminder of the selected crops to an editor too', async () => {
    serveDetail(SHARED);
    const { user } = await openInteractionPage();
    await selectPepper(user);

    expect(namedButton(/^Crear recordatorio/)).toBeVisible();
    await user.click(namedButton(/^Crear recordatorio/));
    expect(await screen.findByRole('dialog')).toBeVisible();
  });

  it.each([
    [MODE_NAMES.read, {}],
    [MODE_NAMES.read, SHARED],
    [MODE_NAMES.position, {}],
    [MODE_NAMES.position, SHARED]
  ])(
    'in the mode %s with %o opens the outlook of the bed',
    async (mode, detail) => {
      serveDetail(detail);
      vi.mocked(getAnomalyOutlook).mockReturnValue(new Promise(() => {}));
      const { user } = await openInteractionPage({ mode });

      await user.keyboard('p');

      await waitFor(() => expect(getAnomalyOutlook).toHaveBeenCalled());
    }
  );

  it.each([{}, SHARED])(
    'with %o has the outlook action in the menu of the bed',
    async (detail) => {
      serveDetail(detail);
      const { user } = await openInteractionPage({ mode: MODE_NAMES.position });

      await user.click(namedButton(BED_MENU));
      const menu = await screen.findByRole('menu');

      expect(
        within(menu).getByRole('menuitem', { name: /^Ver plagas/ })
      ).toBeVisible();
    }
  );

  it('asks for the seed lots of the shared location', async () => {
    serveDetail(SHARED);
    const { user } = await openInteractionPage({ bedId: GARDEN_IDS.seedbed });
    await showCatalog(user);

    await user.click(namedButton('Sembrar Albahaca'));

    await waitFor(() =>
      expect(getAllSeedLotsByPlant).toHaveBeenCalledWith('plant-2', 'loc-1')
    );
  });

  it('explains the lost access when saving the crops is not found', async () => {
    serveDetail(SHARED);
    vi.mocked(batchPlacePlantInstances).mockRejectedValueOnce(
      new ApiError('', 404)
    );
    const { user } = await openInteractionPage();
    await showCatalog(user);
    startCatalogDrag('Albahaca', 'plant-2');
    dropPlantAt({ x: 50, y: 100 }, 'plant-2');
    endCatalogDrag('Albahaca');
    vi.mocked(getLocationLayout).mockRejectedValue(new ApiError('', 404));

    await user.click(savePlantingButton());

    expect(await screen.findByText(/hayas perdido el acceso/)).toBeVisible();
    expect(batchPlacePlantInstances).toHaveBeenCalledTimes(1);
  });

  it('says that the access may be gone when a refresh no longer finds it', async () => {
    serveDetail(SHARED);
    const { queryClient } = await openInteractionPage();
    vi.mocked(getLocationLayout).mockRejectedValue(new ApiError('', 404));

    await act(async () => {
      await queryClient
        .getMutationCache()
        .build(queryClient, {
          mutationFn: () => Promise.reject(new ApiError('', 404)),
          retry: false
        })
        .execute(undefined)
        .catch(() => undefined);
    });

    expect(await screen.findByText(/hayas perdido el acceso/)).toBeVisible();
    await waitFor(() => expect(getBedList).not.toHaveBeenCalled());
  });
});
