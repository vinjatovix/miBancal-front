import { screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  answerQuestion,
  ANSWERS,
  cardDay,
  changeCardDay,
  clickCrops,
  cropNode,
  openGardenWithCrops,
  queryDetailsCard,
  queryQuestion,
  selectCrops,
  TOMATO_NAME,
  type GardenPage
} from '../../../test-utils/cropDetailsPage';
import {
  goToMode,
  MODE_NAMES,
  namedButton,
  restoreLayoutPage,
  savePlantingButton,
  showCatalog,
  stubLayoutPage,
  tapAt,
  TOOL_NAMES
} from '../../../test-utils/layoutInteractionPage';
import {
  BED_NAMES,
  markedCount,
  markUnplaced,
  PRESSED
} from '../../../test-utils/placeManyPage';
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
const EMPTY_POINT = { x: 100, y: 230 };

async function openWithTouchedDay(day: string = threeWeeksAgo) {
  const page = await openGardenWithCrops();
  await selectCrops(page, TOMATO_NAME);
  await changeCardDay(day);
  return page;
}

function expectOnePendingChange(): void {
  expect(savePlantingButton()).toHaveTextContent('(1)');
}

function expectSelected(name: string): void {
  expect(
    screen.getByRole('combobox', { name: `Estado de ${name}` })
  ).toBeInTheDocument();
}

const SELECTION_CHANGES: readonly [
  string,
  (page: GardenPage) => Promise<void> | void,
  () => void
][] = [
  [
    'clicking another crop',
    () => clickCrops('Pimiento'),
    () => expectSelected('Pimiento')
  ],
  [
    'pressing and clicking another crop',
    ({ user }) => user.click(cropNode('Pimiento')),
    () => expectSelected('Pimiento')
  ],
  [
    'pressing an empty point',
    () => tapAt(EMPTY_POINT),
    () => expect(queryDetailsCard()).not.toBeInTheDocument()
  ],
  [
    'Escape',
    ({ user }) => {
      cropNode(TOMATO_NAME).focus();
      return user.keyboard('{Escape}');
    },
    () => expect(queryDetailsCard()).not.toBeInTheDocument()
  ],
  [
    'the clear button',
    ({ user }) => user.click(namedButton(/^Limpiar/)),
    () => expect(queryDetailsCard()).not.toBeInTheDocument()
  ],
  [
    'the brush',
    ({ user }) => user.click(namedButton(TOOL_NAMES.brush)),
    () => expect(namedButton(TOOL_NAMES.brush)).toHaveAttribute(PRESSED, 'true')
  ],
  [
    'an unplaced crop',
    (page) => markUnplaced(page, BED_NAMES.ground, 1),
    () => expect(markedCount()).toBe(1)
  ]
];

describe('LocationLayoutPage - leaving a crop with unapplied details', () => {
  beforeEach(() => {
    stubLayoutPage();
    freezeToday();
  });

  afterEach(() => {
    vi.useRealTimers();
    restoreLayoutPage();
  });

  it.each(SELECTION_CHANGES)(
    'asks once with %s and goes on after applying',
    async (_way, change, expectChanged) => {
      const page = await openWithTouchedDay();

      await change(page);
      expect(queryQuestion()).toBeInTheDocument();
      await answerQuestion(page, ANSWERS.apply);

      expectChanged();
      expectOnePendingChange();
    }
  );

  it.each(SELECTION_CHANGES)(
    'goes on with %s after discarding',
    async (_way, change, expectChanged) => {
      const page = await openWithTouchedDay();

      await change(page);
      await answerQuestion(page, ANSWERS.discard);

      expectChanged();
      expect(savePlantingButton()).toBeDisabled();
    }
  );

  it.each(SELECTION_CHANGES)(
    'keeps the crop and the data when the question after %s is closed',
    async (_way, change) => {
      const page = await openWithTouchedDay();

      await change(page);
      await answerQuestion(page, ANSWERS.close);

      expect(cardDay()).toHaveValue(threeWeeksAgo);
      expect(markedCount()).toBe(0);
    }
  );

  it('keeps the crop and shows the error when the day is not valid', async () => {
    const page = await openWithTouchedDay('');

    clickCrops('Pimiento');
    await answerQuestion(page, ANSWERS.apply);

    expect(cardDay()).toHaveValue('');
    expect(cardDay()).toHaveAccessibleDescription('Elige el día de siembra');
  });

  it('asks before choosing a plant of the catalogue', async () => {
    const page = await openWithTouchedDay();
    await showCatalog(page.user);

    await page.user.click(namedButton('Sembrar Albahaca'));
    await answerQuestion(page, ANSWERS.apply);

    expect(queryDetailsCard()).not.toBeInTheDocument();
    expectOnePendingChange();
  });

  it('applies and follows with the question about the unsaved plan', async () => {
    const page = await openWithTouchedDay();

    await goToMode(page.user, MODE_NAMES.read);
    await answerQuestion(page, ANSWERS.apply);

    expect(await screen.findByRole('alertdialog')).toBeInTheDocument();
    expect(
      screen.getByRole('radio', { name: MODE_NAMES.plants })
    ).toBeChecked();
  });

  it('changes the mode after discarding the only data', async () => {
    const page = await openWithTouchedDay();

    await goToMode(page.user, MODE_NAMES.read);
    await answerQuestion(page, ANSWERS.discard);

    expect(screen.getByRole('radio', { name: MODE_NAMES.read })).toBeChecked();
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  });

  it('does not ask for the same crop, the same tool nor the same mode', async () => {
    const page = await openWithTouchedDay();

    clickCrops(TOMATO_NAME);
    await page.user.click(namedButton(TOOL_NAMES.select));
    await goToMode(page.user, MODE_NAMES.plants);

    expect(queryQuestion()).not.toBeInTheDocument();
    expect(cardDay()).toHaveValue(threeWeeksAgo);
  });
});
