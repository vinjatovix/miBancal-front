import { screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type {
  LayoutCrop,
  PlacedBedSummary
} from '../../../../src/types/Location/LocationLayout';
import { getBedForEdit } from '../../../../src/services/beds.service';
import { buildBed } from '../../../fixtures/beds/buildBed';
import {
  buildLayoutCrop,
  buildPlacedBed
} from '../../../fixtures/locations/buildLocationLayout';
import {
  restoreCanvasGeometry,
  stubIdentityCanvasGeometry
} from '../../../test-utils/identityCanvasGeometry';
import {
  chooseCatalogPlant,
  cursorLayer,
  cursorMarks,
  hoverCanvas,
  isCollidingMark,
  layoutCanvas,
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
      data: [
        buildCursorPreviewPlant('plant-1'),
        buildCursorPreviewPlant('plant-2')
      ],
      pagination: { page: 1, limit: 50, totalPages: 1, totalItems: 2 }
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
  getPlantRelationsForPlants: vi.fn().mockResolvedValue([])
}));

vi.mock('../../../../src/services/seedLots.service', () => ({
  getAllSeedLotsByPlant: vi.fn().mockResolvedValue([])
}));

const BED_ID = '22222222-2222-4222-8222-222222222221';
const SEEDBED_ID = '22222222-2222-4222-8222-222222222223';
const HOLE_ID = '55555555-5555-4555-8555-555555555551';

const pepper = buildLayoutCrop({
  id: '44444444-4444-4444-8444-444444444441',
  plantId: 'plant-3',
  position: { x: 50, y: 50 },
  growthStatus: 'planted',
  version: 1
});

function seed(id: string, x: number): LayoutCrop {
  return buildLayoutCrop({
    id,
    plantId: 'plant-2',
    position: { x, y: 25 },
    growthStatus: 'seeded',
    holeId: HOLE_ID
  });
}

function bed(crops: readonly LayoutCrop[] = []): PlacedBedSummary {
  return buildPlacedBed({
    id: BED_ID,
    bedType: 'in_ground',
    position: { x: 0, y: 0 },
    rotation: 0,
    crops
  });
}

function seedbed(crops: readonly LayoutCrop[] = []): PlacedBedSummary {
  return buildPlacedBed({
    id: SEEDBED_ID,
    name: 'Semillero',
    bedType: 'seedbed',
    width: 50,
    height: 50,
    position: { x: 0, y: 0 },
    rotation: 0,
    crops
  });
}

async function openBrush(placedBed: PlacedBedSummary = bed()) {
  const user = await openLayoutPlanting([placedBed]);
  await chooseCatalogPlant(user, 'Albahaca');
  return user;
}

async function findPepper(): Promise<HTMLElement> {
  return screen.findByRole('button', { name: /^Pimiento en 50, 50/ });
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getBedForEdit).mockImplementation(async (id) => ({
    bed: buildBed({ id }),
    etag: '"bed"'
  }));
  stubPointerCapture();
  stubIdentityCanvasGeometry();
});

afterEach(() => {
  restorePointerCapture();
  restoreCanvasGeometry();
});

describe('LocationLayoutPage - cursor preview with the brush', () => {
  it('shows the individual brush on the selected bed', async () => {
    await openBrush();
    tapCanvas({ clientX: 10, clientY: 10 });

    hoverCanvas();

    expect(cursorMarks()).toHaveLength(1);
  });

  it('shows nothing before a bed is selected', async () => {
    await openBrush();

    hoverCanvas();

    expect(cursorLayer()).toBeNull();
  });

  it('shows the two plants of a double row', async () => {
    const user = await openBrush();
    tapCanvas({ clientX: 10, clientY: 10 });
    await user.click(screen.getByRole('button', { name: 'Doble hilera' }));

    hoverCanvas({ clientX: 60, clientY: 100 });

    expect(cursorMarks()).toHaveLength(2);
  });

  it('warns that nothing was sown when clicking a colliding preview off any crop', async () => {
    await openBrush(bed([pepper]));
    await findPepper();
    tapCanvas({ clientX: 10, clientY: 10 });

    hoverCanvas({ clientX: 70, clientY: 50 });

    expect(cursorMarks().map(isCollidingMark)).toEqual([true]);
    tapCanvas({ clientX: 70, clientY: 50 });
    expect(
      await screen.findByText(
        'No se colocó ninguna planta: todas colisionan o desbordan el bancal'
      )
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /^Guardar cambios \(/ })
    ).not.toBeInTheDocument();
  });

  it('marks every double row plant over a crop and sows none on click', async () => {
    const user = await openBrush(bed([pepper]));
    const pepperNode = await findPepper();
    tapCanvas({ clientX: 10, clientY: 10 });
    await user.click(screen.getByRole('button', { name: 'Doble hilera' }));

    hoverCanvas({ clientX: 50, clientY: 50 }, pepperNode);

    expect(cursorMarks().map(isCollidingMark)).toEqual([true, true]);
    tapCanvas({ clientX: 50, clientY: 50 }, pepperNode);
    expect(await findPepper()).toHaveAttribute('aria-pressed', 'false');
    expect(
      screen.queryByRole('button', { name: /^Guardar cambios \(/ })
    ).not.toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});

describe('LocationLayoutPage - cursor preview in a seedbed', () => {
  it('shows the hole centre without the vital radius', async () => {
    await openBrush(seedbed());
    tapCanvas({ clientX: 10, clientY: 10 });

    hoverCanvas({ clientX: 25, clientY: 25 });

    await waitFor(() => expect(cursorLayer()).not.toBeNull());
    expect(
      cursorLayer()?.querySelector('.location-placement-layer__radius')
    ).toBeNull();
    expect(
      cursorLayer()?.querySelector('.location-placement-layer__center')
    ).not.toBeNull();
  });

  it('marks the preview over a saved hole as colliding', async () => {
    await openBrush(
      seedbed([
        seed('44444444-4444-4444-8444-444444444451', 25),
        seed('44444444-4444-4444-8444-444444444452', 25.2)
      ])
    );
    tapCanvas({ clientX: 10, clientY: 10 });
    await waitFor(() =>
      expect(layoutCanvas().querySelector('.hole-mark-node')).not.toBeNull()
    );
    const holeMark =
      layoutCanvas().querySelector('.hole-mark-node') ?? layoutCanvas();

    hoverCanvas({ clientX: 25, clientY: 25 }, holeMark);

    await waitFor(() => expect(cursorMarks()).toHaveLength(1));
    expect(cursorMarks().map(isCollidingMark)).toEqual([true]);
  });
});
