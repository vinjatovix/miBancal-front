import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  changeCardDay,
  openGardenWithCrops,
  selectCrops,
  stubTouchScreen,
  TOMATO_NAME
} from '../../../test-utils/cropDetailsPage';
import { expectEditable } from '../../../test-utils/cropFieldLocks';
import {
  chooseBrush,
  namedButton,
  restoreLayoutPage,
  savePlantingButton,
  stubLayoutPage
} from '../../../test-utils/layoutInteractionPage';
import { pressKey } from '../../../test-utils/layoutOutcome';
import {
  BED_NAMES,
  drawStroke,
  markedCount,
  markUnplaced,
  openGarden,
  PARTIAL_STROKE,
  redoButton,
  undoButton,
  unplacedCount
} from '../../../test-utils/placeManyPage';
import { planTransform } from '../../../test-utils/planTransform';
import {
  DAY_LABEL,
  DAY_REQUIRED,
  freezeToday,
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

beforeEach(stubLayoutPage);

afterEach(() => {
  vi.useRealTimers();
  restoreLayoutPage();
});

type Page = Awaited<ReturnType<typeof openGarden>>;
type BedName = (typeof BED_NAMES)[keyof typeof BED_NAMES];

function unplacedCrops(bed: BedName): readonly HTMLElement[] {
  return within(screen.getByRole('group', { name: bed })).getAllByRole(
    'button',
    { name: /^Seleccionar (?!todos)/ }
  );
}

function markAll({ user }: Page, bed: BedName): Promise<void> {
  return user.click(
    within(screen.getByRole('group', { name: bed })).getByRole('button', {
      name: /^Seleccionar todos/
    })
  );
}

async function viewAfter(change: () => unknown): Promise<string> {
  await change();
  return planTransform();
}

async function openWithMark() {
  const page = await openGarden();
  await markUnplaced(page, BED_NAMES.ground, 1);
  await page.user.click(namedButton('Acercar'));
  return { page, view: planTransform() };
}

async function markBesideCard(day: string) {
  stubTouchScreen({ landscape: true });
  const page = await openGardenWithCrops();
  await selectCrops(page, TOMATO_NAME);
  await page.user.click(namedButton(/^1 cultivo/));
  const dayField = screen.getByLabelText(DAY_LABEL);
  await waitFor(() => expectEditable(dayField));
  fireEvent.change(dayField, { target: { value: day } });
  await page.user.click(namedButton('Alejar'));
  const before = planTransform();
  await page.user.click(namedButton('Seleccionar Albahaca'));
  return { before };
}

describe('LocationLayoutPage - view when marking unplaced crops', () => {
  it('fits the bed with all its crops or with only one', async () => {
    const page = await openGarden();
    const before = planTransform();

    const withAll = await viewAfter(() => markAll(page, BED_NAMES.second));

    expect(markedCount(BED_NAMES.second)).toBe(2);
    expect(withAll).not.toBe(before);
    expect(await viewAfter(() => pressKey('f'))).toBe(withAll);

    await markAll(page, BED_NAMES.second);
    expect(markedCount(BED_NAMES.second)).toBe(0);
    await page.user.click(namedButton('Alejar'));
    expect(planTransform()).not.toBe(withAll);

    await markUnplaced(page, BED_NAMES.second, 1);
    expect(planTransform()).toBe(withAll);
  });

  it('stays with another crop of the same bed and moves to another bed', async () => {
    const { page, view } = await openWithMark();

    await page.user.click(unplacedCrops(BED_NAMES.ground)[1]);
    expect(markedCount()).toBe(2);
    expect(planTransform()).toBe(view);

    await markUnplaced(page, BED_NAMES.second, 1);
    expect(markedCount(BED_NAMES.second)).toBe(1);
    expect(planTransform()).not.toBe(view);
  });

  it.each([
    [
      'the mark is removed',
      ({ user }: Page) => user.click(unplacedCrops(BED_NAMES.ground)[0])
    ],
    ['Escape is pressed', ({ user }: Page) => user.keyboard('{Escape}')]
  ])('stays when %s', async (_reason, unmark) => {
    const { page, view } = await openWithMark();

    await unmark(page);

    expect(markedCount()).toBe(0);
    expect(planTransform()).toBe(view);
  });

  it('stays when the crops are placed, undone and redone', async () => {
    const page = await openGarden();
    await markUnplaced(page, BED_NAMES.ground, 2);
    await page.user.click(namedButton('Acercar'));
    const view = planTransform();

    drawStroke(PARTIAL_STROKE);
    expect(unplacedCount()).toBe(5);
    expect(planTransform()).toBe(view);

    await page.user.click(undoButton());
    expect(unplacedCount()).toBe(6);
    expect(planTransform()).toBe(view);

    await page.user.click(redoButton());
    expect(unplacedCount()).toBe(5);
    expect(planTransform()).toBe(view);
  });

  it('fits the bed on a touch screen', async () => {
    stubTouchScreen();
    const page = await openGarden();
    const before = planTransform();

    await markUnplaced(page, BED_NAMES.second, 1);

    expect(markedCount(BED_NAMES.second)).toBe(1);
    expect(planTransform()).not.toBe(before);
  });
});

describe('LocationLayoutPage - marking with unapplied details', () => {
  beforeEach(freezeToday);

  it('fits the bed and keeps the valid data in the plan', async () => {
    const page = await openGardenWithCrops();
    await selectCrops(page, TOMATO_NAME);
    await changeCardDay(SOWING_DAYS.threeWeeksAgo);
    await chooseBrush(page.user);
    await page.user.click(namedButton('Alejar'));
    const before = planTransform();

    await markUnplaced(page, BED_NAMES.ground, 1);

    expect(markedCount()).toBe(1);
    expect(savePlantingButton()).toHaveTextContent('(1)');
    expect(planTransform()).not.toBe(before);
  });

  it('applies the valid data and fits the bed beside the open card', async () => {
    const { before } = await markBesideCard(SOWING_DAYS.threeWeeksAgo);

    expect(markedCount()).toBe(1);
    expect(savePlantingButton()).toHaveTextContent('(1)');
    expect(planTransform()).not.toBe(before);
  });

  it('stays with the card open when the data is not valid', async () => {
    const { before } = await markBesideCard('');

    expect(markedCount()).toBe(0);
    expect(planTransform()).toBe(before);
    expect(screen.getByLabelText(DAY_LABEL)).toHaveValue('');
    expect(screen.getByLabelText(DAY_LABEL)).toHaveAccessibleDescription(
      DAY_REQUIRED
    );
  });
});
