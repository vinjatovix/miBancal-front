import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  cardDay,
  changeCardDay,
  clickCrops,
  cropNode,
  openGardenWithCrops,
  queryDetailsCard,
  SAVED_SEEDS,
  SAVED_TOMATO,
  selectCrops,
  stubTouchScreen,
  TOMATO_NAME,
  type GardenPage
} from '../../../test-utils/cropDetailsPage';
import {
  chooseBrush,
  goToMode,
  namedButton,
  restoreLayoutPage,
  savePlantingButton,
  showCatalog,
  stubLayoutPage,
  tapAt,
  showUnplacedCrops,
  TOOL_NAMES
} from '../../../test-utils/layoutInteractionPage';
import {
  BED_NAMES,
  markedCount,
  markUnplaced,
  PRESSED
} from '../../../test-utils/placeManyPage';
import { expectEditable } from '../../../test-utils/cropFieldLocks';
import { freezeToday, SOWING_DAYS } from '../../../test-utils/sowingDayPage';
import { MODE_NAMES } from '../../../fixtures/layoutModeNames';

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
const TOMATO_AND_SEEDS = [SAVED_TOMATO, ...SAVED_SEEDS];
const EMPTY_POINT = { x: 100, y: 230 };

async function openWithTouchedDay(
  day: string = threeWeeksAgo,
  crops: Parameters<typeof openGardenWithCrops>[0] = undefined
) {
  const page = await openGardenWithCrops(crops);
  await selectCrops(page, TOMATO_NAME);
  await changeCardDay(day);
  return page;
}

function seedbedHole(): HTMLElement {
  return namedButton(/^Golpe de 2 semillas/);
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
    'goes on with %s and keeps the data in the plan',
    async (_way, change, expectChanged) => {
      const page = await openWithTouchedDay();

      await change(page);

      expectChanged();
      expectOnePendingChange();
    }
  );

  it.each(SELECTION_CHANGES)(
    'keeps the crop and the data that is not valid with %s',
    async (_way, change) => {
      const page = await openWithTouchedDay('');

      await change(page);

      expectSelected(TOMATO_NAME);
      expect(cardDay()).toHaveFocus();
      expect(cardDay()).toHaveAccessibleDescription('Elige el día de siembra');
    }
  );

  it('goes on with a shift click on a hole of another bed and keeps the data in the plan', async () => {
    await openWithTouchedDay(threeWeeksAgo, TOMATO_AND_SEEDS);

    fireEvent.click(seedbedHole(), { shiftKey: true });

    expect(seedbedHole()).toHaveAttribute(PRESSED, 'true');
    expect(cropNode(TOMATO_NAME)).toHaveAttribute(PRESSED, 'false');
    expectOnePendingChange();
  });

  it('keeps the crop and the data that is not valid with a shift click on a hole of another bed', async () => {
    await openWithTouchedDay('', TOMATO_AND_SEEDS);

    fireEvent.click(seedbedHole(), { shiftKey: true });

    expectSelected(TOMATO_NAME);
    expect(seedbedHole()).toHaveAttribute(PRESSED, 'false');
    expect(cardDay()).toHaveFocus();
    expect(cardDay()).toHaveAccessibleDescription('Elige el día de siembra');
  });

  it('keeps the crop and shows the error when the day is not valid', async () => {
    await openWithTouchedDay('');

    clickCrops('Pimiento');

    expect(cardDay()).toHaveValue('');
    expect(cardDay()).toHaveAccessibleDescription('Elige el día de siembra');
  });

  it('keeps the data when choosing a plant of the catalogue', async () => {
    const page = await openWithTouchedDay();
    await chooseBrush(page.user);
    await showCatalog(page.user);

    await page.user.click(namedButton('Sembrar Albahaca'));

    expect(queryDetailsCard()).not.toBeInTheDocument();
    expectOnePendingChange();
  });

  it('keeps the data when marking an unplaced crop with the brush', async () => {
    const page = await openWithTouchedDay();
    await chooseBrush(page.user);

    await markUnplaced(page, BED_NAMES.ground, 1);

    expect(markedCount()).toBe(1);
    expectOnePendingChange();
  });

  it.each([
    { name: 'goes on', day: threeWeeksAgo, lists: 1 },
    { name: 'stays with an empty day', day: '', lists: 0 }
  ])(
    '$name when opening the unplaced crops beside the card on a touch screen',
    async ({ day, lists }) => {
      stubTouchScreen({ landscape: true });
      const page = await openGardenWithCrops();
      await selectCrops(page, TOMATO_NAME);
      await page.user.click(namedButton(/^1 cultivo/));
      const dayField = screen.getByLabelText('Día de siembra');
      await waitFor(() => expectEditable(dayField));
      fireEvent.change(dayField, { target: { value: day } });

      await showUnplacedCrops(page.user);

      expect(
        screen.queryAllByRole('dialog', { name: 'Cultivos sin sitio' })
      ).toHaveLength(lists);
      expect(screen.queryAllByLabelText('Día de siembra')).toHaveLength(
        1 - lists
      );
    }
  );

  it('does not open the unplaced crops later, once the day is corrected', async () => {
    stubTouchScreen({ landscape: true });
    const page = await openGardenWithCrops();
    await selectCrops(page, TOMATO_NAME);
    await page.user.click(namedButton(/^1 cultivo/));
    const dayField = screen.getByLabelText('Día de siembra');
    await waitFor(() => expectEditable(dayField));
    fireEvent.change(dayField, { target: { value: '' } });
    await showUnplacedCrops(page.user);

    fireEvent.change(dayField, { target: { value: threeWeeksAgo } });
    await page.user.click(namedButton(/^1 cultivo/));

    expect(screen.queryByLabelText('Día de siembra')).not.toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('follows a change of mode with the question about the unsaved plan', async () => {
    const page = await openWithTouchedDay();

    await goToMode(page.user, MODE_NAMES.read);

    expect(await screen.findByRole('alertdialog')).toBeInTheDocument();
    expect(
      screen.getByRole('radio', { name: MODE_NAMES.plants })
    ).toBeChecked();
  });

  it('keeps the data in the card with the same crop, tool or mode', async () => {
    const page = await openWithTouchedDay();

    clickCrops(TOMATO_NAME);
    await page.user.click(namedButton(TOOL_NAMES.select));
    await goToMode(page.user, MODE_NAMES.plants);

    expect(cardDay()).toHaveValue(threeWeeksAgo);
  });
});
