import { screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  chooseBrush,
  namedButton,
  pepperCrop,
  restoreLayoutPage,
  stubLayoutPage,
  TOOL_NAMES
} from '../../../test-utils/layoutInteractionPage';
import {
  BED_NAMES,
  drawStroke,
  FULL_STROKE,
  markedCount,
  openGarden,
  openMarked,
  placementHint,
  PRESSED,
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

const ALL_OF_GROUND = 'Seleccionar todos los cultivos sin sitio de Suelo';

describe('LocationLayoutPage - marking every unplaced crop of a bed', () => {
  it('marks them, deselects the placed crops and goes to the brush', async () => {
    const { user } = await openGarden();
    await user.click(namedButton(TOOL_NAMES.select));
    await user.click(pepperCrop());
    expect(pepperCrop()).toHaveAttribute(PRESSED, 'true');

    await chooseBrush(user);
    await user.click(namedButton(ALL_OF_GROUND));

    expect(markedCount()).toBe(6);
    expect(markedCount(BED_NAMES.second)).toBe(0);
    expect(pepperCrop()).toHaveAttribute(PRESSED, 'false');
    expect(namedButton(TOOL_NAMES.brush)).toHaveAttribute(PRESSED, 'true');
    expect(placementHint()).toBe('Traza en Suelo para colocar 6 cultivos');
  });

  it('completes the marks of the bed', async () => {
    const { user } = await openMarked({ count: 2 });

    await user.click(namedButton(ALL_OF_GROUND));

    expect(markedCount()).toBe(6);
  });

  it('unmarks them when all are marked and goes back to the select tool', async () => {
    const { user } = await openMarked();
    expect(namedButton(ALL_OF_GROUND)).toHaveAttribute(PRESSED, 'true');

    await user.click(namedButton(ALL_OF_GROUND));

    expect(markedCount()).toBe(0);
    expect(namedButton(TOOL_NAMES.select)).toHaveAttribute(PRESSED, 'true');
  });

  it('places the crops in the order of the list', async () => {
    const { user } = await openGarden();
    await user.click(namedButton(ALL_OF_GROUND));
    await user.click(namedButton('Hilera simple'));

    drawStroke(FULL_STROKE);

    expect(unplacedCount()).toBe(0);
    const placedInOrder = screen
      .getAllByRole('button', { name: /^(Albahaca|Tomate).* en / })
      .map((crop) => crop.getAttribute('aria-label') ?? '')
      .map((name) => ({
        plant: name.split(' ')[0],
        x: Number(/ en ([\d.]+),/.exec(name)?.[1])
      }))
      .sort((a, b) => a.x - b.x)
      .map(({ plant }) => plant);
    expect(placedInOrder).toEqual([
      ...Array.from({ length: 3 }, () => 'Albahaca'),
      ...Array.from({ length: 3 }, () => 'Tomate')
    ]);
  });
});
