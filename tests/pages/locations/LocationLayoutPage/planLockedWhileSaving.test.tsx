import { act, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  updateLocation,
  updateLocationLayout
} from '../../../../src/services/locations.service';
import {
  batchPlacePlantInstances,
  getAllPlantInstancesByBeds
} from '../../../../src/services/plantInstances.service';
import { createDeferred } from '../../../test-utils/createDeferred';
import {
  openGardenWithCrops,
  SAVED_NOTICE
} from '../../../test-utils/cropDetailsPage';
import {
  namedButton,
  openInteractionPage,
  restoreLayoutPage,
  showUnplacedCrops,
  stubLayoutPage,
  tapAt
} from '../../../test-utils/layoutInteractionPage';
import { pressKey } from '../../../test-utils/layoutOutcome';
import {
  dragGroundBed,
  EMPTY_FLOOR,
  POSITION_GARDEN,
  POSITION_WAYS,
  sowBasil,
  SOWING_WAYS,
  sowSecondBasil,
  type ChangeWay
} from '../../../test-utils/planChangeWays';
import {
  pendingCount,
  planPositions,
  planSnapshot
} from '../../../test-utils/planSnapshot';
import { freezeToday } from '../../../test-utils/sowingDayPage';
import { MODE_NAMES } from '../../../fixtures/layoutModeNames';

vi.mock('../../../../src/services/locations.service', async () => {
  const mocks = await import('../../../test-utils/layoutServiceMocks');
  return {
    ...mocks.buildLocationsServiceMock(),
    updateLocationLayout: vi.fn()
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

type User = Awaited<ReturnType<typeof openInteractionPage>>['user'];

const NETWORK_FAILURE = new TypeError('Failed to fetch');

const DISCARD_WAY: ChangeWay = {
  name: 'discards with the button',
  change: (user) => user.click(namedButton('Descartar cambios'))
};

async function openSowing(): Promise<User> {
  const { user } = await openGardenWithCrops();
  return user;
}

async function openPositioning(): Promise<User> {
  vi.mocked(getAllPlantInstancesByBeds).mockResolvedValue({ data: [] });
  const { user } = await openInteractionPage({
    mode: MODE_NAMES.position,
    layout: POSITION_GARDEN
  });
  return user;
}

async function settle(): Promise<void> {
  await act(async () => {
    await new Promise((resolve) => {
      setTimeout(resolve, 0);
    });
  });
}

function saveWithKeyboard(): void {
  pressKey('s', { ctrlKey: true });
}

type SaveRequest = (...args: never[]) => Promise<unknown>;

function retainSave(request: SaveRequest): () => void {
  const response = createDeferred<never>();
  vi.mocked(request).mockReturnValue(response.promise);
  return () => response.reject(NETWORK_FAILURE);
}

const MODES = [
  {
    mode: 'sowing',
    ways: [...SOWING_WAYS, DISCARD_WAY],
    open: openSowing,
    changeFirst: sowBasil,
    request: batchPlacePlantInstances
  },
  {
    mode: 'positioning',
    ways: [...POSITION_WAYS, DISCARD_WAY],
    open: openPositioning,
    changeFirst: dragGroundBed,
    request: updateLocationLayout
  }
] as const;

beforeEach(() => {
  stubLayoutPage();
  freezeToday();
});

afterEach(() => {
  vi.useRealTimers();
  restoreLayoutPage();
});

describe.each(MODES)(
  'LocationLayoutPage - plan saved while $mode',
  ({ ways, open, changeFirst, request }) => {
    it.each(ways)('$name without a save', async ({ prepare, change }) => {
      const user = await open();
      await changeFirst(user);
      await prepare?.(user);
      const before = planSnapshot();

      await change(user);

      await waitFor(() => expect(planSnapshot()).not.toEqual(before));
    });

    it.each(ways)(
      'keeps the plan as it was during a save when it $name',
      async ({ prepare, change }) => {
        const user = await open();
        const untouched = planPositions();
        await changeFirst(user);
        await prepare?.(user);
        const before = planSnapshot();
        const rejectSave = retainSave(request);
        saveWithKeyboard();
        await waitFor(() => expect(request).toHaveBeenCalledOnce());

        await change(user);
        await settle();
        expect(planSnapshot()).toEqual(before);

        await act(async () => rejectSave());
        await screen.findByRole('alert');
        expect(planSnapshot()).toEqual(before);

        pressKey('z', { ctrlKey: true });
        await waitFor(() => expect(planPositions()).toEqual(untouched));
      }
    );

    it('sends a single request when it is saved twice', async () => {
      const user = await open();
      await changeFirst(user);
      const rejectSave = retainSave(request);

      saveWithKeyboard();
      saveWithKeyboard();
      await settle();
      saveWithKeyboard();
      await settle();

      expect(request).toHaveBeenCalledOnce();
      await act(async () => rejectSave());
    });
  }
);

describe('LocationLayoutPage - tabs of the column during a save', () => {
  it('open and keep the marked crop', async () => {
    const user = await openSowing();
    await sowBasil(user);
    await user.click(namedButton('Cambiar planta'));
    await showUnplacedCrops(user);
    await user.click(namedButton('Seleccionar Albahaca'));
    const rejectSave = retainSave(batchPlacePlantInstances);
    saveWithKeyboard();
    await waitFor(() =>
      expect(batchPlacePlantInstances).toHaveBeenCalledOnce()
    );

    await user.click(screen.getByRole('tab', { name: 'Catálogo' }));
    expect(screen.getByRole('searchbox')).toBeVisible();

    await user.click(screen.getByRole('tab', { name: /^Sin sitio/ }));
    expect(namedButton('Seleccionar Albahaca')).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    await act(async () => rejectSave());
  });
});

describe('LocationLayoutPage - after a save', () => {
  it('keeps the number of pending crops after a failed save', async () => {
    const user = await openSowing();
    await sowBasil(user);
    const rejectSave = retainSave(batchPlacePlantInstances);
    saveWithKeyboard();
    await waitFor(() => expect(batchPlacePlantInstances).toHaveBeenCalled());

    sowSecondBasil();
    await act(async () => rejectSave());

    await waitFor(() => expect(pendingCount()).toBe(1));
  });

  it('leaves a new crop pending once the save is confirmed', async () => {
    vi.mocked(batchPlacePlantInstances).mockResolvedValue({ data: [] });
    const user = await openSowing();
    await sowBasil(user);
    saveWithKeyboard();
    await screen.findByText(SAVED_NOTICE);
    expect(pendingCount()).toBe(0);

    sowSecondBasil();

    expect(pendingCount()).toBe(1);
  });

  it('does not send the north while the plan is saved', async () => {
    const user = await openPositioning();
    dragGroundBed();
    tapAt(EMPTY_FLOOR);
    retainSave(updateLocationLayout);
    saveWithKeyboard();
    await waitFor(() => expect(updateLocationLayout).toHaveBeenCalled());

    await user.click(namedButton('Guardar'));
    await settle();

    expect(updateLocation).not.toHaveBeenCalled();
  });
});
