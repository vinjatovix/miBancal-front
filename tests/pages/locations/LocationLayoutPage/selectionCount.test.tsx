import { fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  buildGroundBed,
  buildInteractionGarden
} from '../../../fixtures/locations/buildInteractionGarden';
import {
  buildLayoutCrop,
  buildPlacedBed
} from '../../../fixtures/locations/buildLocationLayout';
import { layoutCanvas } from '../../../test-utils/layoutCursorPreviewPage';
import {
  namedButton,
  openInteractionPage,
  restoreLayoutPage,
  stubLayoutPage,
  TOOL_NAMES
} from '../../../test-utils/layoutInteractionPage';
import { stubTouchScreen } from '../../../test-utils/cropDetailsPage';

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

const SECOND_BED_ID = '22222222-2222-4222-8222-222222222223';

function cropsAt(firstId: number, ...heights: readonly number[]) {
  return heights.map((y, index) =>
    buildLayoutCrop({
      id: `44444444-4444-4444-8444-4444444445${firstId + index}`,
      plantId: 'plant-3',
      position: { x: 50, y },
      version: 1
    })
  );
}

const TWO_BEDS = buildInteractionGarden({
  placedBeds: [
    buildGroundBed(cropsAt(10, 50, 150)),
    buildPlacedBed({
      id: SECOND_BED_ID,
      name: 'Arriate',
      position: { x: 200, y: 0 },
      rotation: 0,
      crops: cropsAt(20, 40, 100, 160)
    })
  ]
});

describe('LocationLayoutPage - number of selected crops', () => {
  it.each([
    ['a desktop', () => undefined, /^5 plantas seleccionadas$/],
    ['a touch screen', stubTouchScreen, /^5 cultivos/]
  ])(
    'is in the bar and not on the plan with crops of two beds on %s',
    async (_device, prepare, count) => {
      prepare();
      const { user } = await openInteractionPage({ layout: TWO_BEDS });
      await user.click(namedButton(TOOL_NAMES.select));

      for (const crop of screen.getAllByRole('button', { name: /^Pimiento/ }))
        fireEvent.click(crop, { shiftKey: true });

      expect(
        screen.getByRole('toolbar', { name: 'Acciones de selección' })
          .firstElementChild?.firstElementChild
      ).toHaveTextContent(count);
      expect(
        layoutCanvas().querySelectorAll('.bed-selection-bounding-box')
      ).toHaveLength(2);
      expect(layoutCanvas()).not.toHaveTextContent(/seleccionadas/);
    }
  );
});
