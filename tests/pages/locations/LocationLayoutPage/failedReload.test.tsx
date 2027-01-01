import { onlineManager } from '@tanstack/react-query';
import { act, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { LAYOUT_RELOAD_LIMIT_MS } from '../../../../src/pages/locations/LocationLayoutPage/hooks/layoutReload';
import {
  getLocationForEdit,
  getLocationLayout,
  type LocationLayoutWithMeta
} from '../../../../src/services/locations.service';
import { batchPlacePlantInstances } from '../../../../src/services/plantInstances.service';
import { ApiError } from '../../../../src/shared/errors/ApiError';
import { NetworkError } from '../../../../src/shared/errors/NetworkError';
import { locationKeys } from '../../../../src/shared/reactQuery/locationKeys';
import { buildAuthUser } from '../../../fixtures/auth/authFixtures';
import { buildInteractionGarden } from '../../../fixtures/locations/buildInteractionGarden';
import { buildLocation } from '../../../fixtures/locations/buildLocation';
import { buildPlantInstance } from '../../../fixtures/plantInstances/buildPlantInstance';
import { MODE_NAMES } from '../../../fixtures/layoutModeNames';
import { createDeferred } from '../../../test-utils/createDeferred';
import {
  openGardenWithCrops,
  SAVED_NOTICE,
  type GardenPage
} from '../../../test-utils/cropDetailsPage';
import {
  goToMode,
  namedButton,
  openInteractionPage,
  restoreLayoutPage,
  stubLayoutPage,
  tapAt
} from '../../../test-utils/layoutInteractionPage';
import { pressKey } from '../../../test-utils/layoutOutcome';
import { sowBasil, sowSecondBasil } from '../../../test-utils/planChangeWays';
import { pendingCount } from '../../../test-utils/planSnapshot';
import { freezeToday } from '../../../test-utils/sowingDayPage';

vi.mock('../../../../src/services/locations.service', async () => {
  const mocks = await import('../../../test-utils/layoutServiceMocks');
  return {
    ...mocks.buildLocationsServiceMock(),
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

const NOTICES = {
  pendingOutdated:
    'No hemos podido actualizar el plano. Tus cambios siguen aquí',
  savedOutdated: 'Guardado, pero no hemos podido actualizar el plano',
  fieldOutdated: 'El plano está guardado. Falta actualizarlo',
  fieldSaving: 'Espera a que se guarde el plano',
  updated: 'Plano actualizado',
  notFound: 'Localización no encontrada'
} as const;

const { id: USER_ID } = buildAuthUser();
const NO_NETWORK = new TypeError('Failed to fetch');
const MORE_HOLES = [
  { x: 90, y: 100 },
  { x: 90, y: 60 },
  { x: 90, y: 180 },
  { x: 90, y: 140 }
];

const mockedLayout = vi.mocked(getLocationLayout);
const mockedPlace = vi.mocked(batchPlacePlantInstances);

function sownBasils(): readonly HTMLElement[] {
  return screen.queryAllByRole('button', { name: /^Albahaca/ });
}

function saveWithKeyboard(): void {
  pressKey('s', { ctrlKey: true });
}

async function openSownPlan(): Promise<GardenPage> {
  const page = await openGardenWithCrops();
  await sowBasil(page.user);
  return page;
}

function acceptSowings({ server }: GardenPage): void {
  mockedPlace.mockImplementation(async ({ bedId, items }) => {
    const data = items.map(({ id, plantId, position }) =>
      buildPlantInstance({ id, bedId, plantId, position })
    );
    for (const crop of data) server.set(crop.id, crop);
    return { data };
  });
}

async function settle(): Promise<void> {
  await act(async () => {
    await new Promise((resolve) => {
      setTimeout(resolve, 0);
    });
  });
}

beforeEach(() => {
  stubLayoutPage();
  vi.mocked(getLocationForEdit).mockResolvedValue({
    location: buildLocation({ id: 'loc-1' }),
    etag: '"1"'
  });
  freezeToday();
});

afterEach(() => {
  onlineManager.setOnline(true);
  vi.useRealTimers();
  restoreLayoutPage();
});

describe('LocationLayoutPage - the save and the reload fail', () => {
  async function failBoth(page: GardenPage): Promise<void> {
    mockedPlace.mockRejectedValue(NO_NETWORK);
    mockedLayout.mockRejectedValueOnce(NO_NETWORK);
    saveWithKeyboard();
    await screen.findByText(NOTICES.pendingOutdated);
    expect(page.queryClient.isFetching()).toBe(0);
  }

  it('keeps the plan with the five pending crops', async () => {
    const page = await openSownPlan();
    MORE_HOLES.forEach((hole) => tapAt(hole));
    expect(pendingCount()).toBe(5);

    await failBoth(page);

    expect(sownBasils()).toHaveLength(5);
    expect(namedButton('Guardar cambios (5)')).toBeInTheDocument();
  });

  it('undoes the last crop afterwards', async () => {
    const page = await openSownPlan();
    sowSecondBasil();
    await failBoth(page);

    pressKey('z', { ctrlKey: true });

    await waitFor(() => expect(pendingCount()).toBe(1));
    expect(sownBasils()).toHaveLength(1);
  });

  it('reads the plan again and takes the notice away', async () => {
    const page = await openSownPlan();
    await failBoth(page);

    await page.user.click(namedButton('Reintentar'));

    await waitFor(() =>
      expect(screen.queryByText(NOTICES.pendingOutdated)).toBeNull()
    );
    expect(screen.queryByText(NOTICES.updated)).toBeNull();
    expect(pendingCount()).toBe(1);
  });

  it('does not free a new save with the read of an earlier retry', async () => {
    const page = await openSownPlan();
    await failBoth(page);
    const retriedRead = createDeferred<LocationLayoutWithMeta>();
    mockedLayout.mockReturnValueOnce(retriedRead.promise);
    await page.user.click(namedButton('Reintentar'));
    mockedPlace.mockReturnValue(createDeferred<never>().promise);
    saveWithKeyboard();

    await act(async () =>
      retriedRead.resolve({ layout: buildInteractionGarden(), etag: '"9"' })
    );
    await settle();
    sowSecondBasil();

    expect(sownBasils()).toHaveLength(1);
  });

  it('says not found when the plan is gone', async () => {
    await openSownPlan();
    mockedPlace.mockRejectedValue(NO_NETWORK);
    mockedLayout.mockRejectedValue(new ApiError('Missing', 404));

    saveWithKeyboard();

    expect(await screen.findByText(NOTICES.notFound)).toBeInTheDocument();
  });
});

describe('LocationLayoutPage - sowing without a connection', () => {
  it('says that there is no connection', async () => {
    await openSownPlan();
    mockedPlace.mockRejectedValue(new NetworkError(NO_NETWORK));

    saveWithKeyboard();

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Sin conexión');
    expect(alert).not.toHaveTextContent('Error en la solicitud');
    expect(pendingCount()).toBe(1);
  });
});

describe('LocationLayoutPage - only the reload fails', () => {
  async function saveWithoutReload(): Promise<GardenPage> {
    const page = await openSownPlan();
    acceptSowings(page);
    mockedLayout.mockRejectedValueOnce(NO_NETWORK);
    saveWithKeyboard();
    await screen.findByText(NOTICES.savedOutdated);
    return page;
  }

  it('says that it is saved and keeps the plan locked', async () => {
    await saveWithoutReload();

    sowSecondBasil();

    expect(sownBasils()).toHaveLength(1);
    expect(screen.queryByText(SAVED_NOTICE)).toBeNull();
  });

  it('does not say that it is still saving', async () => {
    await saveWithoutReload();

    expect(screen.queryByText(/^Guardando/)).toBeNull();
    for (const button of screen.getAllByRole('button', { name: /^Guardar/ }))
      expect(button).toHaveAttribute('aria-disabled', 'true');
  });

  it('says in the sowing fields that only the plan is out of date', async () => {
    await saveWithoutReload();

    expect(screen.getAllByText(NOTICES.fieldOutdated)).not.toHaveLength(0);
    expect(screen.queryByText(NOTICES.fieldSaving)).toBeNull();
  });

  it('frees the plan with a retry', async () => {
    const { user } = await saveWithoutReload();

    await user.click(namedButton('Reintentar'));

    expect(await screen.findByText(NOTICES.updated)).toBeInTheDocument();
    expect(screen.queryByText(NOTICES.savedOutdated)).toBeNull();
    sowSecondBasil();
    expect(sownBasils()).toHaveLength(2);
  });

  it('frees the plan when the connection comes back', async () => {
    await saveWithoutReload();

    act(() => onlineManager.setOnline(false));
    act(() => onlineManager.setOnline(true));

    expect(await screen.findByText(NOTICES.updated)).toBeInTheDocument();
  });

  it('does not stay locked when the read arrives at the time limit', async () => {
    const page = await openSownPlan();
    acceptSowings(page);
    const lateRead = createDeferred<LocationLayoutWithMeta>();
    mockedLayout.mockReturnValueOnce(lateRead.promise);
    let reachLimit: () => void = () => undefined;
    const { setTimeout: realSetTimeout } = globalThis;
    vi.spyOn(globalThis, 'setTimeout').mockImplementation(
      (handler, delay, ...args) => {
        if (delay !== LAYOUT_RELOAD_LIMIT_MS)
          return realSetTimeout(handler, delay, ...args);
        reachLimit = handler;
        return realSetTimeout(() => undefined, 0);
      }
    );
    saveWithKeyboard();
    await waitFor(() => expect(mockedLayout).toHaveBeenCalledTimes(2));

    await act(async () => {
      reachLimit();
      lateRead.resolve({ layout: buildInteractionGarden(), etag: '"9"' });
    });
    vi.mocked(globalThis.setTimeout).mockRestore();

    expect(await screen.findByText(NOTICES.updated)).toBeInTheDocument();
    sowSecondBasil();
    expect(pendingCount()).toBe(1);
  });
});

describe('LocationLayoutPage - what the plan does not lose', () => {
  it('stays open while the failed details of the location are read again', async () => {
    vi.mocked(getLocationForEdit).mockRejectedValueOnce(NO_NETWORK);
    await openSownPlan();
    vi.mocked(getLocationForEdit).mockReturnValue(
      createDeferred<never>().promise
    );

    act(() => onlineManager.setOnline(false));
    act(() => onlineManager.setOnline(true));
    await settle();

    expect(getLocationForEdit).toHaveBeenCalledTimes(2);
    expect(pendingCount()).toBe(1);
  });

  it('does not carry the pending crops to another location', async () => {
    const page = await openInteractionPage({ exits: [] });
    page.queryClient.setQueryData(locationKeys.layout('loc-2'), {
      layout: buildInteractionGarden(),
      etag: '"1"'
    });
    page.queryClient.setQueryData(locationKeys.detail(USER_ID, 'loc-2'), {
      location: buildLocation({ id: 'loc-2' }),
      etag: '"1"'
    });
    await sowBasil(page.user);
    mockedPlace.mockRejectedValue(NO_NETWORK);
    mockedLayout.mockRejectedValueOnce(NO_NETWORK);
    saveWithKeyboard();
    await screen.findByText(NOTICES.pendingOutdated);

    mockedLayout.mockReturnValue(createDeferred<never>().promise);
    await act(async () => page.router?.navigate('/locations/loc-2/layout'));
    await page.user.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', {
        name: /^Descartar/
      })
    );
    await goToMode(page.user, MODE_NAMES.plants);

    expect(sownBasils()).toHaveLength(0);
    expect(screen.queryByRole('button', { name: 'Reintentar' })).toBeNull();
    expect(pendingCount()).toBe(0);
  });
});
