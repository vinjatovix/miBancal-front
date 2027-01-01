import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  getBedForEdit,
  getBedList
} from '../../../../src/services/beds.service';
import type {
  LayoutCrop,
  PlacedBedSummary
} from '../../../../src/types/Location/LocationLayout';
import { buildBed } from '../../../fixtures/beds/buildBed';
import {
  buildLayoutCrop,
  buildPlacedBed
} from '../../../fixtures/locations/buildLocationLayout';
import { omitKeys } from '../../../fixtures/omitKeys';
import {
  restoreCanvasGeometry,
  stubIdentityCanvasGeometry
} from '../../../test-utils/identityCanvasGeometry';
import {
  chooseCatalogPlant,
  cursorLayer,
  hoverCanvas,
  layoutCanvas,
  mousePointer,
  openLayoutPlanting,
  tapCanvas
} from '../../../test-utils/layoutCursorPreviewPage';
import {
  restorePointerCapture,
  stubPointerCapture
} from '../../../test-utils/pointerCapture';
import { showUnplacedCrops } from '../../../test-utils/layoutInteractionPage';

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

const mockedGetBedList = vi.mocked(getBedList);
const mockedGetBedForEdit = vi.mocked(getBedForEdit);

const BED_ID = '22222222-2222-4222-8222-222222222221';
const TARGET_ID = '22222222-2222-4222-8222-222222222222';
const PLANT_NAME = 'Tomate Corazón de Buey';

const pepper = buildLayoutCrop({
  id: '44444444-4444-4444-8444-444444444441',
  plantId: 'plant-3',
  position: { x: 20, y: 20 },
  version: 1
});

const unplacedBasil = omitKeys(
  buildLayoutCrop({
    id: '44444444-4444-4444-8444-444444444442',
    plantId: 'plant-2',
    version: 1
  }),
  ['position']
);

function bed(
  id: string,
  name: string,
  x: number,
  crops: readonly LayoutCrop[]
): PlacedBedSummary {
  return buildPlacedBed({
    id,
    name,
    width: 100,
    height: 100,
    position: { x, y: 0 },
    rotation: 0,
    bedType: 'raised_bed',
    crops
  });
}

function garden(crops: readonly LayoutCrop[]): readonly PlacedBedSummary[] {
  return [
    bed(BED_ID, 'Bancal Tomates 1', 0, crops),
    bed(TARGET_ID, 'Bancal grande', 200, [])
  ];
}

async function openIndividualBrush(crops: readonly LayoutCrop[] = []) {
  const user = await openLayoutPlanting(garden(crops));
  await chooseCatalogPlant(user, PLANT_NAME);
  await user.keyboard('p');
  tapCanvas({ clientX: 10, clientY: 10 });
  return user;
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedGetBedList.mockResolvedValue(
    garden([]).map(({ id, name, position }) =>
      buildBed({
        id,
        name,
        bedType: 'raised_bed',
        locationId: 'loc-1',
        location: { id: 'loc-1', name: 'Huerto de casa' },
        position
      })
    )
  );
  mockedGetBedForEdit.mockImplementation(async (id) => ({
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

describe('LocationLayoutPage - hidden cursor preview', () => {
  it('hides the preview when the select tool becomes active', async () => {
    const user = await openIndividualBrush();
    hoverCanvas();
    expect(cursorLayer()).not.toBeNull();

    await user.keyboard('v');

    expect(cursorLayer()).toBeNull();
  });

  it('shows nothing without a chosen plant', async () => {
    const user = await openLayoutPlanting(garden([]));
    await user.keyboard('p');
    tapCanvas({ clientX: 10, clientY: 10 });

    hoverCanvas();

    expect(cursorLayer()).toBeNull();
  });

  it('shows nothing for a touch pointer', async () => {
    await openIndividualBrush();

    hoverCanvas({ pointerType: 'touch' });

    expect(cursorLayer()).toBeNull();
  });

  it('hides the preview when the pointer leaves the canvas', async () => {
    await openIndividualBrush();
    hoverCanvas();
    expect(cursorLayer()).not.toBeNull();

    fireEvent.pointerLeave(layoutCanvas(), mousePointer());

    expect(cursorLayer()).toBeNull();
  });

  it('replaces the preview with the brush stroke', async () => {
    const user = await openLayoutPlanting(garden([]));
    await chooseCatalogPlant(user, PLANT_NAME);
    tapCanvas({ clientX: 10, clientY: 10 });
    hoverCanvas();
    expect(cursorLayer()).not.toBeNull();

    fireEvent.pointerDown(layoutCanvas(), mousePointer());
    hoverCanvas({ buttons: 1, clientX: 80 });

    expect(
      layoutCanvas().querySelector('.bed-brush-preview-layer')
    ).not.toBeNull();
    expect(cursorLayer()).toBeNull();
  });

  it('hides the preview while the keyboard help is open', async () => {
    const user = await openIndividualBrush();
    hoverCanvas();
    expect(cursorLayer()).not.toBeNull();

    await user.click(screen.getByRole('button', { name: 'Atajos de teclado' }));
    hoverCanvas({ clientX: 70 });

    expect(
      screen.getByRole('dialog', { name: 'Atajos de teclado del diseñador' })
    ).toBeInTheDocument();
    expect(cursorLayer()).toBeNull();
  });

  it('hides the preview while an unplaced crop is marked', async () => {
    const user = await openIndividualBrush([pepper, unplacedBasil]);
    hoverCanvas();
    expect(cursorLayer()).not.toBeNull();

    await user.click(screen.getByRole('button', { name: 'Cambiar planta' }));
    await showUnplacedCrops(user);
    await user.click(
      within(
        screen.getByRole('region', { name: 'Cultivos sin sitio' })
      ).getByRole('button', { name: 'Seleccionar Albahaca' })
    );
    hoverCanvas({ clientX: 70 });

    expect(cursorLayer()).toBeNull();
  });

  it('hides the preview while a transplant is being placed', async () => {
    const user = await openLayoutPlanting(garden([pepper]));
    await chooseCatalogPlant(user, PLANT_NAME);
    await user.keyboard('v');
    await user.click(await screen.findByRole('button', { name: /^Pimiento/ }));
    await user.click(screen.getByRole('button', { name: 'Trasplantar' }));
    const dialog = await screen.findByRole('dialog');
    await user.click(
      await within(dialog).findByRole('radio', {
        name: 'Bancal grande'
      })
    );
    await user.click(
      within(dialog).getByRole('button', { name: 'Colocar en el plano' })
    );

    hoverCanvas({ clientX: 250, clientY: 50 });

    expect(
      await screen.findByRole('toolbar', {
        name: 'Colocar el trasplante en Bancal grande'
      })
    ).toBeInTheDocument();
    expect(cursorLayer()).toBeNull();
  });
});
