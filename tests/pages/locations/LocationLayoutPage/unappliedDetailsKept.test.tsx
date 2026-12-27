import { fireEvent } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  cardDay,
  changeCardDay,
  openGardenWithCrops,
  queryQuestion,
  SAVED_PEPPER,
  SAVED_SEEDS,
  SAVED_TOMATO,
  selectCrops,
  TOMATO_NAME
} from '../../../test-utils/cropDetailsPage';
import {
  dropPlantAt,
  namedButton,
  restoreLayoutPage,
  savePlantingButton,
  showCatalog,
  startCatalogDrag,
  stubLayoutPage,
  tapAt
} from '../../../test-utils/layoutInteractionPage';
import { freezeToday, SOWING_DAYS } from '../../../test-utils/sowingDayPage';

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

const { threeWeeksAgo } = SOWING_DAYS;
const OUTSIDE_THE_BEDS = { x: 150, y: 50 };
const FREE_POINT = { x: 20, y: 220 };

async function openWithTouchedDay() {
  const page = await openGardenWithCrops([
    SAVED_TOMATO,
    SAVED_PEPPER,
    ...SAVED_SEEDS
  ]);
  await selectCrops(page, TOMATO_NAME);
  await changeCardDay(threeWeeksAgo);
  return page;
}

function expectUntouchedForm(): void {
  expect(queryQuestion()).not.toBeInTheDocument();
  expect(cardDay()).toHaveValue(threeWeeksAgo);
}

describe('LocationLayoutPage - actions that keep the unapplied details', () => {
  beforeEach(() => {
    stubLayoutPage();
    freezeToday();
  });

  afterEach(() => {
    vi.useRealTimers();
    restoreLayoutPage();
  });

  it('keeps them after pressing outside every bed', async () => {
    await openWithTouchedDay();

    tapAt(OUTSIDE_THE_BEDS);

    expectUntouchedForm();
  });

  it('keeps them after choosing another bed', async () => {
    await openWithTouchedDay();

    fireEvent.click(namedButton(/^Bancal Semillero,/));

    expectUntouchedForm();
  });

  it('keeps them after dropping a plant of the catalogue', async () => {
    const page = await openWithTouchedDay();
    await showCatalog(page.user);

    startCatalogDrag('Albahaca', 'plant-2');
    dropPlantAt(FREE_POINT, 'plant-2');

    expect(savePlantingButton()).toHaveTextContent('(1)');
    expectUntouchedForm();
  });
});
