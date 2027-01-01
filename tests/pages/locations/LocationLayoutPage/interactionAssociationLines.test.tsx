import { fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { getBedForEdit } from '../../../../src/services/beds.service';
import { getPlantRelationsForPlants } from '../../../../src/services/plantRelations.service';
import { buildBed } from '../../../fixtures/beds/buildBed';
import {
  buildLayoutCrop,
  buildPlacedBed
} from '../../../fixtures/locations/buildLocationLayout';
import { buildBatchPlantRelation } from '../../../fixtures/plantRelations/buildPlantRelation';
import { MODE_NAMES } from '../../../fixtures/layoutModeNames';
import {
  restoreCanvasGeometry,
  stubIdentityCanvasGeometry
} from '../../../test-utils/identityCanvasGeometry';
import {
  chooseCatalogPlant,
  openLayoutPlanting,
  tapCanvas
} from '../../../test-utils/layoutCursorPreviewPage';
import {
  restorePointerCapture,
  stubPointerCapture
} from '../../../test-utils/pointerCapture';

vi.mock('../../../../src/services/locations.service', () => ({
  getLocationLayout: vi.fn(),
  getLocationList: vi.fn().mockResolvedValue({
    data: [],
    pagination: { page: 1, limit: 100, totalPages: 1, totalItems: 0 }
  }),
  updateLocation: vi.fn()
}));

vi.mock('../../../../src/services/beds.service', () => ({
  createBed: vi.fn(),
  deleteBed: vi.fn(),
  getBedForEdit: vi.fn(),
  getBedList: vi.fn(),
  updateBed: vi.fn()
}));

vi.mock('../../../../src/services/plants.service', async () => {
  const { buildCursorPreviewPlant } =
    await import('../../../fixtures/plants/buildCursorPreviewPlant');
  return {
    getPlantsByIds: vi.fn((ids: readonly string[]) =>
      Promise.resolve(
        new Map(ids.map((id) => [id, buildCursorPreviewPlant(id)]))
      )
    ),
    getPlantById: vi.fn((id: string) =>
      Promise.resolve(buildCursorPreviewPlant(id))
    ),
    getPlantList: vi.fn().mockResolvedValue({
      data: [buildCursorPreviewPlant('plant-2')],
      pagination: { page: 1, limit: 50, totalPages: 1, totalItems: 1 }
    })
  };
});

vi.mock(
  '../../../../src/services/plantInstances.service',
  async (importOriginal) => ({
    ...(await importOriginal<
      typeof import('../../../../src/services/plantInstances.service')
    >()),
    batchPlacePlantInstances: vi.fn().mockResolvedValue({ data: [] }),
    getAllPlantInstancesByBeds: vi.fn().mockResolvedValue({ data: [] }),
    batchRemovePlantInstances: vi.fn().mockResolvedValue(undefined),
    batchUpdatePlantInstances: vi.fn().mockResolvedValue({ data: [] }),
    transplantPlantInstances: vi.fn()
  })
);

vi.mock('../../../../src/services/plantRelations.service', () => ({
  getPlantRelationsForPlants: vi.fn()
}));

vi.mock('../../../../src/services/seedLots.service', () => ({
  getAllSeedLotsByPlant: vi.fn().mockResolvedValue([])
}));

const INSPECTION = { name: 'Fundamento agronómico de la asociación' };

const bed = buildPlacedBed({
  bedType: 'in_ground',
  position: { x: 0, y: 0 },
  rotation: 0,
  crops: [
    buildLayoutCrop({
      id: '44444444-4444-4444-8444-444444444441',
      plantId: 'plant-3',
      position: { x: 50, y: 50 },
      growthStatus: 'planted'
    }),
    buildLayoutCrop({
      id: '44444444-4444-4444-8444-444444444442',
      plantId: 'plant-1',
      position: { x: 50, y: 150 },
      growthStatus: 'planted'
    })
  ]
});

function findLine(): Promise<HTMLElement> {
  return screen.findByRole('button', { name: /^Asociación simbiótica/ });
}

function bedButton(): HTMLElement {
  return screen.getByRole('button', { name: /^Bancal Bancal Tomates 1,/ });
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getBedForEdit).mockImplementation(async (id) => ({
    bed: buildBed({ id }),
    etag: '"bed"'
  }));
  vi.mocked(getPlantRelationsForPlants).mockResolvedValue([
    buildBatchPlantRelation({
      sourcePlantId: 'plant-1',
      targetPlantId: 'plant-3',
      source: { scope: 'plant', value: 'plant-1' },
      target: { scope: 'plant', value: 'plant-3' },
      proximity: { minDistanceCm: 0, maxDistanceCm: 150 }
    })
  ]);
  stubPointerCapture();
  stubIdentityCanvasGeometry();
});

afterEach(() => {
  restorePointerCapture();
  restoreCanvasGeometry();
});

describe('LocationLayoutPage - association lines by state', () => {
  it('shows the lines and lets the pointer through with the brush and a plant', async () => {
    const user = await openLayoutPlanting([bed]);
    await chooseCatalogPlant(user, 'Albahaca');

    const line = await findLine();

    expect(line.closest('g')).toHaveAttribute('pointer-events', 'none');
  });

  it('opens the inspection with Enter while the pointer goes through', async () => {
    const user = await openLayoutPlanting([bed]);
    await chooseCatalogPlant(user, 'Albahaca');
    const line = await findLine();

    line.focus();
    await user.keyboard('{Enter}');

    expect(await screen.findByRole('dialog', INSPECTION)).toBeInTheDocument();
  });

  it('opens the inspection with a click with the brush and no plant', async () => {
    const user = await openLayoutPlanting([bed]);
    await user.keyboard('b');
    const line = await findLine();

    fireEvent.click(line);

    expect(line.closest('g')).not.toHaveAttribute('pointer-events');
    expect(await screen.findByRole('dialog', INSPECTION)).toBeInTheDocument();
  });
});

describe('LocationLayoutPage - creation form', () => {
  it('keeps the mode and the selection after closing the bed form', async () => {
    const user = await openLayoutPlanting([bed]);
    await user.click(screen.getByRole('radio', { name: MODE_NAMES.position }));
    tapCanvas({}, bedButton());

    await user.click(screen.getByRole('button', { name: 'Añadir' }));
    await user.click(screen.getByRole('menuitem', { name: 'Bancal' }));
    await user.click(
      await screen.findByRole('button', { name: 'Cerrar panel de creación' })
    );

    expect(
      screen.getByRole('radio', { name: MODE_NAMES.position })
    ).toBeChecked();
    expect(bedButton()).toHaveAttribute('aria-pressed', 'true');
  });
});
