import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  namedButton,
  openInteractionPage,
  pepperCrop,
  restoreLayoutPage,
  savePlantingButton,
  showCatalog,
  stubLayoutPage,
  tapAt,
  TOOL_NAMES
} from '../../../test-utils/layoutInteractionPage';
import {
  pepperCropCount,
  planMarkup,
  pressKey
} from '../../../test-utils/layoutOutcome';
import {
  drawStroke,
  FULL_STROKE,
  openMarked,
  redoButton,
  undoButton,
  unplacedCount
} from '../../../test-utils/placeManyPage';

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

afterEach(restoreLayoutPage);

type Modifiers = NonNullable<Parameters<typeof pressKey>[1]>;

const ACTION_KEYS: readonly (readonly [string, Modifiers])[] = [
  ['Delete', {}],
  ['Backspace', {}],
  ['Delete', { shiftKey: true }],
  ['d', { ctrlKey: true }],
  ['d', { metaKey: true }],
  ['c', {}],
  ['r', {}],
  ['u', {}],
  ['e', {}],
  ['[', {}],
  [']', {}],
  ['ArrowUp', {}],
  ['ArrowRight', {}],
  ['Enter', {}],
  [' ', {}]
];

const DUPLICATE_KEYS: readonly Modifiers[] = [
  { ctrlKey: true },
  { metaKey: true }
];

async function openJustPlaced() {
  const page = await openMarked({ count: 2 });
  drawStroke(FULL_STROKE);
  return page;
}

async function openJustSown() {
  const page = await openInteractionPage();
  await showCatalog(page.user);
  await page.user.click(namedButton('Sembrar Albahaca'));
  tapAt({ x: 90, y: 220 });
  return page;
}

async function openCarriedSelection() {
  const page = await openInteractionPage();
  await page.user.click(namedButton(TOOL_NAMES.select));
  await page.user.click(pepperCrop());
  await page.user.click(namedButton(TOOL_NAMES.brush));
  return page;
}

describe('LocationLayoutPage - keys on the highlighted crops with the brush', () => {
  it.each([
    ['just placed from the list', openJustPlaced],
    ['just sown from the catalog', openJustSown],
    ['selected before with the select tool', openCarriedSelection]
  ])('change nothing on crops %s', async (_origin, open) => {
    await open();
    const before = planMarkup();
    const save = savePlantingButton().textContent;

    ACTION_KEYS.forEach(([key, modifiers]) => {
      pressKey(key, modifiers);
      pressKey(key, modifiers, pepperCrop());
    });

    expect(planMarkup()).toBe(before);
    expect(savePlantingButton()).toHaveTextContent(save ?? '');
    expect(document.querySelector('[role="dialog"]')).toBeNull();
  });

  it.each(DUPLICATE_KEYS)(
    'keep %o away from the browser',
    async (modifiers) => {
      await openCarriedSelection();

      expect(pressKey('d', modifiers)).toBe(false);
    }
  );

  it('still undo and redo', async () => {
    await openJustPlaced();
    const placed = unplacedCount();

    pressKey('z', { ctrlKey: true });
    expect(unplacedCount()).toBe(placed + 2);
    expect(redoButton()).toBeEnabled();
    pressKey('z', { ctrlKey: true, shiftKey: true });

    expect(unplacedCount()).toBe(placed);
    expect(undoButton()).toBeEnabled();
  });

  it('act again with the select tool', async () => {
    await openCarriedSelection();
    pressKey('v');

    pressKey('Delete');

    expect(pepperCropCount()).toBe(0);
  });
});
