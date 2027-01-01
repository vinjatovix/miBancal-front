import { screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { batchUpdatePlantInstances } from '../../../../src/services/plantInstances.service';
import { GROUND_UNPLACED } from '../../../fixtures/locations/buildUnplacedGarden';
import {
  chooseBrush,
  groundBed,
  namedButton,
  restoreLayoutPage,
  savePlantingButton,
  stubLayoutPage,
  tapAt,
  TOOL_NAMES
} from '../../../test-utils/layoutInteractionPage';
import {
  BED_NAMES,
  beginStroke,
  conflictPreview,
  drawStroke,
  freePreview,
  FULL_STROKE,
  markedCount,
  markUnplaced,
  openGarden,
  openMarked,
  PATTERN_NAMES,
  placementHint,
  PRESSED,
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

const SEEDBED_POINT = { x: 550, y: 50 };

describe('LocationLayoutPage - placing marked crops with the brush', () => {
  it('goes from the select tool to the brush and places with the first stroke', async () => {
    const page = await openGarden();
    await chooseBrush(page.user);
    await page.user.click(namedButton(PATTERN_NAMES.singleRow));
    await page.user.click(namedButton(TOOL_NAMES.select));

    await markUnplaced(page);

    expect(namedButton(TOOL_NAMES.brush)).toHaveAttribute(PRESSED, 'true');
    expect(groundBed()).toHaveAttribute(PRESSED, 'true');
    expect(placementHint()).toBe('Traza en Suelo para colocar 6 cultivos');
    drawStroke(FULL_STROKE);
    expect(unplacedCount()).toBe(0);
  });

  it('activates the bed of the marked crop', async () => {
    await openMarked({ bed: BED_NAMES.second, count: 1 });

    expect(groundBed()).toHaveAttribute(PRESSED, 'false');
    expect(placementHint()).toBe('Traza en Arriate para colocar 1 cultivo');
    drawStroke({ from: { x: 50, y: 250 }, to: { x: 50, y: 250 } });
    expect(unplacedCount(BED_NAMES.second)).toBe(1);
  });

  it('places six crops with one stroke and keeps them selected', async () => {
    await openMarked();

    drawStroke(FULL_STROKE);

    expect(unplacedCount()).toBe(0);
    expect(savePlantingButton()).toHaveAccessibleName('Guardar cambios (6)');
    expect(screen.queryByText(/^Cultivos colocados/)).not.toBeInTheDocument();
    const placed = screen.getAllByRole('button', { name: /^Albahaca/ });
    expect(placed).toHaveLength(3);
    placed.forEach((crop) => expect(crop).toHaveAttribute(PRESSED, 'true'));
  });

  it('undoes and redoes the stroke in one step, still marked', async () => {
    const { user } = await openMarked();
    drawStroke(FULL_STROKE);

    await user.click(undoButton());
    expect(markedCount()).toBe(6);

    await user.click(redoButton());
    expect(unplacedCount()).toBe(0);
  });

  it('previews each crop with its radius and the conflicts', async () => {
    await openMarked();

    beginStroke(FULL_STROKE);

    expect(freePreview().map(({ radius }) => radius)).toEqual([
      10, 10, 10, 20, 20, 20
    ]);
    expect(conflictPreview()).toEqual([
      { x: 93, y: 50, radius: 20 },
      { x: 134, y: 50, radius: 20 }
    ]);
    expect(savePlantingButton()).toBeDisabled();
  });

  it('uses the pattern chosen with its key', async () => {
    const { user } = await openMarked();

    await user.keyboard('d');

    expect(namedButton(PATTERN_NAMES.doubleRow)).toHaveAttribute(
      PRESSED,
      'true'
    );
    beginStroke(FULL_STROKE);
    expect(new Set(freePreview().map(({ y }) => y)).size).toBe(2);
  });

  it('places the next crop of the list with each click, one by one', async () => {
    await openMarked({ pattern: PATTERN_NAMES.individual });

    [200, 250, 300].forEach((x, index) => {
      tapAt({ x, y: 50 });
      expect(unplacedCount()).toBe(5 - index);
    });

    expect(screen.getAllByRole('button', { name: /^Albahaca/ })).toHaveLength(
      3
    );
    expect(markedCount()).toBe(3);
    expect(screen.queryByText(/^Cultivos colocados/)).not.toBeInTheDocument();
  });

  it('spreads the crops of a seedbed around the point without patterns', async () => {
    const { user } = await openMarked({ bed: BED_NAMES.seedbed });
    const hasPatterns = () =>
      screen.queryByRole('button', { name: PATTERN_NAMES.doubleRow }) !== null;
    expect(hasPatterns()).toBe(false);

    await user.keyboard('hdt');

    expect(hasPatterns()).toBe(false);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(markedCount(BED_NAMES.seedbed)).toBe(3);
    drawStroke({ from: SEEDBED_POINT, to: SEEDBED_POINT });
    expect(unplacedCount(BED_NAMES.seedbed)).toBe(0);
  });

  it('sends the previewed positions only when saving', async () => {
    const { user } = await openMarked();
    beginStroke(FULL_STROKE);
    const positions = freePreview().map(({ x, y }) => ({ x, y }));
    drawStroke(FULL_STROKE);
    expect(batchUpdatePlantInstances).not.toHaveBeenCalled();

    await user.click(savePlantingButton());

    await waitFor(() =>
      expect(batchUpdatePlantInstances).toHaveBeenCalledTimes(1)
    );
    const [request] = vi.mocked(batchUpdatePlantInstances).mock.calls[0];
    expect(request.items).toEqual(
      GROUND_UNPLACED.map(({ id }, index) =>
        expect.objectContaining({ id, position: positions[index] })
      )
    );
  });
});
