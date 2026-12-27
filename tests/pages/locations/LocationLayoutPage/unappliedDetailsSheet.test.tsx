import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  answerQuestion,
  ANSWERS,
  cardDay,
  changeCardDay,
  loadedCardDay,
  openGardenWithCrops,
  queryDetailsCard,
  queryQuestion,
  selectCrops,
  stubTouchScreen,
  TOMATO_NAME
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

const { threeWeeksAgo, yesterday } = SOWING_DAYS;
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

  it.each([
    [ANSWERS.apply, threeWeeksAgo, true],
    [ANSWERS.discard, yesterday, false]
  ])('closes the sheet after %s', async (answer, day, isPending) => {
    const page = await openSheetWithTouchedDay();

    await page.user.click(namedButton('Cerrar ventana'));
    expect(queryDetailsCard()).toBeInTheDocument();
    await answerQuestion(page, answer);

    expect(queryDetailsCard()).not.toBeInTheDocument();
    expect(namedButton(COUNT)).toHaveFocus();
    expect(savePlantingButton().hasAttribute('disabled')).toBe(!isPending);
    await page.user.click(namedButton(COUNT));
    expect(await loadedCardDay()).toHaveValue(day);
  });

  it('closes only the question with Escape', async () => {
    const page = await openSheetWithTouchedDay();
    await page.user.keyboard('{Escape}');
    expect(queryQuestion()).toBeInTheDocument();

    await page.user.keyboard('{Escape}');

    expect(queryQuestion()).not.toBeInTheDocument();
    expect(cardDay()).toHaveValue(threeWeeksAgo);
  });

  it('keeps the sheet open with an error', async () => {
    const page = await openSheetWithTouchedDay('');

    await page.user.keyboard('{Escape}');
    await answerQuestion(page, ANSWERS.apply);

    expect(cardDay()).toHaveFocus();
    expect(cardDay()).toHaveAccessibleDescription('Elige el día de siembra');
  });
});
