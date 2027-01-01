import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  namedButton,
  restoreLayoutPage,
  stubLayoutPage,
  tapAt,
  TOOL_NAMES
} from '../../../test-utils/layoutInteractionPage';
import { fireEvent } from '@testing-library/react';
import {
  BED_NAMES,
  drawStroke,
  FULL_STROKE,
  markedCount,
  markUnplaced,
  openMarked,
  PARTIAL_STROKE,
  PATTERN_NAMES,
  placementHint,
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

const ON_SECOND_BED = { x: 50, y: 250 };

describe('LocationLayoutPage - marks in one bed at a time', () => {
  it('drops the marks of a bed when marking a crop of another', async () => {
    const page = await openMarked();

    await markUnplaced(page, BED_NAMES.second, 1);

    expect(markedCount()).toBe(0);
    expect(markedCount(BED_NAMES.second)).toBe(1);
    expect(placementHint()).toBe('Traza en Arriate para colocar 1 cultivo');
  });

  it('drops the marks of a bed when marking every crop of another', async () => {
    const { user } = await openMarked({ bed: BED_NAMES.second, count: 1 });

    await user.click(
      namedButton('Seleccionar todos los cultivos sin sitio de Suelo')
    );

    expect(markedCount()).toBe(6);
    expect(markedCount(BED_NAMES.second)).toBe(0);
  });

  it('returns unmarked the crops of a bed when another has marks', async () => {
    const page = await openMarked();
    drawStroke(FULL_STROKE);
    await markUnplaced(page, BED_NAMES.second, 2);

    await page.user.click(undoButton());

    expect(unplacedCount()).toBe(6);
    expect(markedCount()).toBe(0);
    expect(markedCount(BED_NAMES.second)).toBe(2);

    await page.user.click(redoButton());
    expect(unplacedCount()).toBe(0);
    expect(markedCount(BED_NAMES.second)).toBe(2);
  });

  it('marks nothing twice when undoing a partial stroke after marking in another bed', async () => {
    const page = await openMarked();
    drawStroke(PARTIAL_STROKE);
    await markUnplaced(page, BED_NAMES.second, 1);

    await page.user.click(undoButton());

    expect(markedCount()).toBe(0);
    expect(markedCount(BED_NAMES.second)).toBe(1);
  });

  it('keeps one bed marked when undoing the crops placed in two beds', async () => {
    const page = await openMarked({
      count: 1,
      pattern: PATTERN_NAMES.individual
    });
    tapAt({ x: 300, y: 50 });
    await markUnplaced(page, BED_NAMES.second, 1);
    tapAt(ON_SECOND_BED);
    const { user } = page;
    await user.click(namedButton(TOOL_NAMES.select));
    await user.click(namedButton(/^Albahaca en 300, 50/));
    fireEvent.click(namedButton(/^Albahaca en 50, 50/), { shiftKey: true });
    await user.click(namedButton(TOOL_NAMES.brush));

    await user.click(undoButton());
    expect(markedCount(BED_NAMES.second)).toBe(1);
    await user.click(undoButton());

    expect(unplacedCount()).toBe(6);
    expect(markedCount()).toBe(0);
    expect(markedCount(BED_NAMES.second)).toBe(1);
  });
});
