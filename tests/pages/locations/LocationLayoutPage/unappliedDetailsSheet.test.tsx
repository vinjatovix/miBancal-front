import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  cardDay,
  changeCardDay,
  loadedCardDay,
  openGardenWithCrops,
  queryDetailsCard,
  selectCrops,
  stubTouchScreen,
  TOMATO_NAME,
  type GardenPage
} from '../../../test-utils/cropDetailsPage';
import {
  namedButton,
  restoreLayoutPage,
  savePlantingButton,
  stubLayoutPage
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
const COUNT = /^1 cultivo/;

async function openSheetWithTouchedDay(day: string = threeWeeksAgo) {
  stubTouchScreen();
  const page = await openGardenWithCrops();
  await page.user.click(namedButton('Cerrar catálogo de plantas'));
  await selectCrops(page, TOMATO_NAME);
  await page.user.click(namedButton(COUNT));
  await changeCardDay(day);
  return page;
}

describe('LocationLayoutPage - closing the sheet with unapplied details', () => {
  beforeEach(() => {
    stubLayoutPage();
    freezeToday();
  });

  afterEach(() => {
    vi.useRealTimers();
    restoreLayoutPage();
  });

  it.each<[string, (page: GardenPage) => Promise<void>]>([
    ['the button', ({ user }) => user.click(namedButton('Cerrar ventana'))],
    ['Escape', ({ user }) => user.keyboard('{Escape}')]
  ])('closes the sheet with %s and keeps the data', async (_way, close) => {
    const page = await openSheetWithTouchedDay();

    await close(page);

    expect(queryDetailsCard()).not.toBeInTheDocument();
    expect(namedButton(COUNT)).toHaveFocus();
    expect(savePlantingButton()).toHaveTextContent('(1)');
    await page.user.click(namedButton(COUNT));
    expect(await loadedCardDay()).toHaveValue(threeWeeksAgo);
  });

  it('keeps the sheet open with an error', async () => {
    const page = await openSheetWithTouchedDay('');

    await page.user.keyboard('{Escape}');

    expect(cardDay()).toHaveFocus();
    expect(cardDay()).toHaveAccessibleDescription('Elige el día de siembra');
  });
});
