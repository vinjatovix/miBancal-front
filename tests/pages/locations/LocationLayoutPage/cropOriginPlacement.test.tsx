import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { batchPlacePlantInstances } from '../../../../src/services/plantInstances.service';
import { GARDEN_IDS } from '../../../fixtures/locations/buildInteractionGarden';
import { MODE_NAMES } from '../../../fixtures/layoutModeNames';
import {
  chooseOrigin,
  ORIGIN_NAMES,
  originOption,
  originQuestion
} from '../../../test-utils/cropOriginField';
import { emulateMobile } from '../../../test-utils/emulateMobile';
import {
  goToMode,
  namedButton,
  restoreLayoutPage,
  showCatalog,
  stubLayoutPage,
  tapAt
} from '../../../test-utils/layoutInteractionPage';
import {
  freezeToday,
  openEmptyGarden,
  savedSowingDays,
  setDay,
  SOWING_DAYS
} from '../../../test-utils/sowingDayPage';

vi.mock('../../../../src/services/locations.service', async () => {
  const mocks = await import('../../../test-utils/layoutServiceMocks');
  return mocks.buildLocationsServiceMock();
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

const FIRST_POINT = { x: 20, y: 40 };
const PLANTED_LABEL = 'Día en que se plantó';
const NURSERY_LABEL = 'Vivero';

type User = Awaited<ReturnType<typeof openEmptyGarden>>;

function savedItems() {
  return vi
    .mocked(batchPlacePlantInstances)
    .mock.calls.flatMap(([{ items }]) => items);
}

async function sowBasil(): Promise<User> {
  const user = await openEmptyGarden();
  await user.click(namedButton('Sembrar Albahaca'));
  return user;
}

async function placeAndSave(user: User) {
  tapAt(FIRST_POINT);
  await savedSowingDays(user);
  const items = savedItems();
  expect(items).toHaveLength(1);
  return items[0];
}

describe('LocationLayoutPage - origin of the crops being placed', () => {
  beforeEach(() => {
    stubLayoutPage();
    freezeToday();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    restoreLayoutPage();
  });

  it('saves a confirmed sowing as seeded', async () => {
    const user = await sowBasil();
    await chooseOrigin(user, ORIGIN_NAMES.seed);

    const item = await placeAndSave(user);

    expect(item).toMatchObject({ sownHere: true, growthStatus: 'seeded' });
  });

  it('confirms no sowing with the initial origin of a bed', async () => {
    const user = await sowBasil();

    const item = await placeAndSave(user);

    expect(item).not.toHaveProperty('sownHere');
    expect(item).not.toHaveProperty('boughtSeedling');
  });

  it('saves the planting day of a bought seedling', async () => {
    const user = await sowBasil();
    setDay(SOWING_DAYS.threeWeeksAgo);
    await chooseOrigin(user, ORIGIN_NAMES.boughtSeedling);
    fireEvent.change(screen.getByLabelText(PLANTED_LABEL), {
      target: { value: SOWING_DAYS.yesterday }
    });

    const item = await placeAndSave(user);

    expect(item.boughtSeedling).toEqual({ plantedAt: SOWING_DAYS.yesterday });
    expect(item).not.toHaveProperty('sownHere');
  });

  it('saves the nursery of a bought seedling', async () => {
    const user = await sowBasil();
    await chooseOrigin(user, ORIGIN_NAMES.boughtSeedling);
    fireEvent.change(screen.getByLabelText(PLANTED_LABEL), {
      target: { value: SOWING_DAYS.today }
    });
    await user.type(screen.getByLabelText(NURSERY_LABEL), 'Vivero Sol');

    const item = await placeAndSave(user);

    expect(item.boughtSeedling).toEqual({
      plantedAt: SOWING_DAYS.today,
      nursery: 'Vivero Sol'
    });
  });

  it('proposes a confirmed sowing in a seedbed', async () => {
    const user = await openEmptyGarden(GARDEN_IDS.seedbed);

    await user.click(namedButton('Sembrar Albahaca'));

    expect(originOption(ORIGIN_NAMES.seed)).toBeChecked();
    expect(originOption(ORIGIN_NAMES.boughtSeedling)).toBeDisabled();
  });

  it('forgets the chosen origin after leaving the sowing mode', async () => {
    const user = await sowBasil();
    await chooseOrigin(user, ORIGIN_NAMES.seed);

    await goToMode(user, MODE_NAMES.position);
    await goToMode(user, MODE_NAMES.plants);
    await showCatalog(user);
    await user.click(namedButton('Sembrar Albahaca'));

    expect(originOption(ORIGIN_NAMES.other)).toBeChecked();
  });

  it('asks in the bar on a mobile', async () => {
    emulateMobile();

    const user = await sowBasil();
    await user.click(namedButton('Cambiar el día y el origen'));

    await waitFor(() =>
      expect(
        screen.getByRole('toolbar', { name: 'Brochas de siembra' })
      ).toContainElement(originQuestion())
    );
  });
});
