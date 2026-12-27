import { act, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import userEvent from '@testing-library/user-event';

import LocationLayoutPage from '../../../../src/pages/locations/LocationLayoutPage/LocationLayoutPage';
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
import { VALID_TEST_TOKEN } from '../../../fixtures/auth/authFixtures';
import {
  buildInteractionGarden,
  GARDEN_IDS
} from '../../../fixtures/locations/buildInteractionGarden';
import { buildLocation } from '../../../fixtures/locations/buildLocation';
import {
  dropPlantAt,
  endCatalogDrag,
  MODE_NAMES,
  namedButton,
  openInteractionPage,
  restoreLayoutPage,
  savePlantingButton,
  selectPepper,
  showCatalog,
  startCatalogDrag,
  stubLayoutPage
} from '../../../test-utils/layoutInteractionPage';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';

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
  it('keeps the outlook and the reminder shortcut for the owner', async () => {
    serveDetail({});
    await openInteractionPage({ mode: MODE_NAMES.plants });

    expect(screen.getByRole('tab', { name: OUTLOOK_TAB })).toBeVisible();
    expect(
      within(await openHelp()).getByText('Crear recordatorio')
    ).toBeVisible();
  });

  it('hides from an editor what only the owner can see', async () => {
    serveDetail(SHARED);
    await openInteractionPage({ mode: MODE_NAMES.plants });

    expect(
      screen.queryByRole('tab', { name: OUTLOOK_TAB })
    ).not.toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Clima' })).toBeVisible();
    expect(
      within(await openHelp()).queryByText('Crear recordatorio')
    ).not.toBeInTheDocument();
  });

  it('offers the reminder of the selected crops only to the owner', async () => {
    serveDetail({});
    const { user } = await openInteractionPage();
    await selectPepper(user);

    expect(namedButton(/^Crear recordatorio/)).toBeVisible();
  });

  it('gives an editor neither the reminder button nor its shortcut', async () => {
    serveDetail(SHARED);
    const { user } = await openInteractionPage();
    await selectPepper(user);

    expect(
      screen.queryByRole('button', { name: /^Crear recordatorio/ })
    ).not.toBeInTheDocument();
    await user.keyboard('c');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it.each([
    [MODE_NAMES.read, {}, true],
    [MODE_NAMES.read, SHARED, false],
    [MODE_NAMES.position, {}, true],
    [MODE_NAMES.position, SHARED, false]
  ])(
    'in the mode %s with %o opens the outlook of the bed: %s',
    async (mode, detail, opens) => {
      serveDetail(detail);
      vi.mocked(getAnomalyOutlook).mockReturnValue(new Promise(() => {}));
      const { user } = await openInteractionPage({ mode });

      await user.keyboard('p');

      expect(vi.mocked(getAnomalyOutlook).mock.calls.length > 0).toBe(opens);
    }
  );

  it.each([
    [{}, 1],
    [SHARED, 0]
  ])(
    'with %o has %i outlook actions in the menu of the bed',
    async (detail, count) => {
      serveDetail(detail);
      const { user } = await openInteractionPage({ mode: MODE_NAMES.position });

      await user.click(namedButton(BED_MENU));
      const menu = await screen.findByRole('menu');

      expect(
        within(menu).getByRole('menuitem', { name: 'Rotar bancal' })
      ).toBeVisible();
      expect(
        within(menu).queryAllByRole('menuitem', { name: /^Ver plagas/ })
      ).toHaveLength(count);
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

  it('falls back to the plan when an editor opens the outlook address', async () => {
    serveDetail(SHARED);
    vi.mocked(getLocationLayout).mockResolvedValue({
      layout: buildInteractionGarden(),
      etag: '"1"'
    });
    renderWithProviders(<LocationLayoutPage />, {
      path: '/locations/:id/layout',
      route: '/locations/loc-1/layout?tab=plagas',
      initialToken: VALID_TEST_TOKEN
    });

    expect(
      await screen.findByRole('tab', { name: 'Plano', selected: true })
    ).toBeVisible();
    expect(getAnomalyOutlook).not.toHaveBeenCalled();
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
