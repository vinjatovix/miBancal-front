import { screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { getLocationLayout } from '../../../../src/services/locations.service';
import { batchUpdatePlantInstances } from '../../../../src/services/plantInstances.service';
import {
  buildUnplacedGarden,
  buildUnplacedGround,
  GROUND_UNPLACED,
  PLACED_PEPPER
} from '../../../fixtures/locations/buildUnplacedGarden';
import {
  isInactive,
  restoreLayoutPage,
  savePlantingButton,
  stubLayoutPage,
  tapAt
} from '../../../test-utils/layoutInteractionPage';
import {
  BED_NAMES,
  drawStroke,
  markedCount,
  openMarked,
  PARTIAL_STROKE,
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

const REST_STROKE = { from: { x: 240, y: 50 }, to: { x: 380, y: 50 } } as const;
const STROKE_ON_PEPPER = {
  from: { x: 95, y: 50 },
  to: { x: 105, y: 50 }
} as const;
async function openAfterPartialStroke() {
  const page = await openMarked();
  drawStroke(PARTIAL_STROKE);
  return page;
}

function serveFirstThreePlaced(): void {
  const crops = GROUND_UNPLACED.map((crop, index) =>
    index < 3 ? { ...crop, position: { x: 20 + 21 * index, y: 50 } } : crop
  );
  vi.mocked(getLocationLayout).mockResolvedValue({
    layout: buildUnplacedGarden(buildUnplacedGround([PLACED_PEPPER, ...crops])),
    etag: '"saved"'
  });
}

describe('LocationLayoutPage - placing marked crops in several strokes', () => {
  it('warns about the crops left and places them with another stroke', async () => {
    await openAfterPartialStroke();

    expect(
      await screen.findByText('Cultivos colocados: 3 de 6. Faltan 3.')
    ).toBeInTheDocument();
    expect(markedCount()).toBe(3);

    drawStroke(REST_STROKE);
    expect(unplacedCount()).toBe(0);
  });

  it('keeps the crops left marked after saving the first stroke', async () => {
    const { user } = await openAfterPartialStroke();
    serveFirstThreePlaced();

    await user.click(savePlantingButton());
    await waitFor(() => expect(isInactive(savePlantingButton())).toBe(true));
    await waitFor(() =>
      expect(savePlantingButton()).toHaveAccessibleName('Guardar cambios')
    );

    expect(batchUpdatePlantInstances).toHaveBeenCalledTimes(1);
    expect(markedCount()).toBe(3);
    drawStroke(REST_STROKE);
    expect(unplacedCount()).toBe(0);
  });

  it('undoes only the last stroke', async () => {
    const { user } = await openAfterPartialStroke();
    drawStroke(REST_STROKE);

    await user.click(undoButton());

    expect(markedCount()).toBe(3);
  });

  it('adds no undo step when nothing fits', async () => {
    await openMarked();

    drawStroke(STROKE_ON_PEPPER);

    expect(
      await screen.findByText('Ningún cultivo cabe en el trazo. Faltan 6.')
    ).toBeInTheDocument();
    expect(markedCount()).toBe(6);
    expect(undoButton()).toBeDisabled();
    expect(savePlantingButton()).toBeDisabled();
  });

  it('names the bed of the marked crops when another one is active', async () => {
    await openMarked({ bed: BED_NAMES.second });
    tapAt(REST_STROKE.from);

    drawStroke(REST_STROKE);

    expect(
      await screen.findByText(
        'Los cultivos marcados son de otro bancal: Arriate. Traza allí para colocarlos.'
      )
    ).toBeInTheDocument();
    expect(savePlantingButton()).toBeDisabled();
  });
});
