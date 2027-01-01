import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { getBedForEdit } from '../../../../src/services/beds.service';
import { getPlantRelationsForPlants } from '../../../../src/services/plantRelations.service';
import type {
  LayoutCrop,
  PlacedBedSummary
} from '../../../../src/types/Location/LocationLayout';
import { buildBed } from '../../../fixtures/beds/buildBed';
import {
  buildLayoutCrop,
  buildPlacedBed
} from '../../../fixtures/locations/buildLocationLayout';
import { buildBatchPlantRelation } from '../../../fixtures/plantRelations/buildPlantRelation';
import {
  restoreCanvasGeometry,
  stubIdentityCanvasGeometry
} from '../../../test-utils/identityCanvasGeometry';
import {
  chooseCatalogPlant,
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

const BED_ID = '22222222-2222-4222-8222-222222222221';
const ON_PREVIEW_LINE = { clientX: 90, clientY: 50 };
const ON_CROPS_LINE = { clientX: 50, clientY: 100 };

const pepper = buildLayoutCrop({
  id: '44444444-4444-4444-8444-444444444441',
  plantId: 'plant-3',
  position: { x: 50, y: 50 },
  growthStatus: 'planted',
  version: 1
});

const tomato = buildLayoutCrop({
  id: '44444444-4444-4444-8444-444444444442',
  plantId: 'plant-1',
  position: { x: 50, y: 150 },
  growthStatus: 'planted',
  version: 1
});

function beneficial(sourcePlantId: string, targetPlantId: string) {
  return buildBatchPlantRelation({
    id: `${sourcePlantId}:${targetPlantId}`,
    sourcePlantId,
    targetPlantId,
    source: { scope: 'plant', value: sourcePlantId },
    target: { scope: 'plant', value: targetPlantId },
    proximity: { minDistanceCm: 0, maxDistanceCm: 150 }
  });
}

function bed(crops: readonly LayoutCrop[]): PlacedBedSummary {
  return buildPlacedBed({
    id: BED_ID,
    bedType: 'in_ground',
    position: { x: 0, y: 0 },
    rotation: 0,
    crops
  });
}

async function openSowing(crops: readonly LayoutCrop[]) {
  const user = await openLayoutPlanting([bed(crops)]);
  await chooseCatalogPlant(user, 'Albahaca');
  return user;
}

function associationLines(): readonly HTMLElement[] {
  return screen.queryAllByRole('button', { name: /^Asociación simbiótica/ });
}

async function lineUnder(point: typeof ON_PREVIEW_LINE): Promise<Element> {
  hoverCanvas(point);
  await waitFor(() => expect(associationLines()).toHaveLength(1));
  return associationLines()[0];
}

function pressOn(line: Element, point: typeof ON_PREVIEW_LINE): void {
  fireEvent.pointerDown(line, mousePointer(point));
  fireEvent.pointerUp(layoutCanvas(), mousePointer(point));
  fireEvent.click(layoutCanvas(), mousePointer(point));
}

async function expectOneSownPlant(): Promise<void> {
  expect(
    await screen.findByRole('button', { name: 'Guardar cambios (1)' })
  ).toBeInTheDocument();
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getBedForEdit).mockImplementation(async (id) => ({
    bed: buildBed({ id }),
    etag: '"bed"'
  }));
  vi.mocked(getPlantRelationsForPlants).mockResolvedValue([
    beneficial('plant-2', 'plant-3')
  ]);
  stubPointerCapture();
  stubIdentityCanvasGeometry();
});

afterEach(() => {
  restorePointerCapture();
  restoreCanvasGeometry();
});

describe('LocationLayoutPage - sowing over an association line', () => {
  it('sows with the individual brush when the press lands on the preview line', async () => {
    const user = await openSowing([pepper]);
    await user.keyboard('p');
    tapCanvas({ clientX: 10, clientY: 10 });
    const line = await lineUnder(ON_PREVIEW_LINE);

    pressOn(line, ON_PREVIEW_LINE);

    await expectOneSownPlant();
    expect(
      screen.getByRole('button', { name: /^Albahaca en 90, 50 centímetros/ })
    ).toBeInTheDocument();
  });

  it('sows with the individual brush when the press lands on a line between crops', async () => {
    vi.mocked(getPlantRelationsForPlants).mockResolvedValue([
      beneficial('plant-1', 'plant-3')
    ]);
    const user = await openSowing([pepper, tomato]);
    await user.keyboard('p');
    tapCanvas({ clientX: 10, clientY: 10 });
    const line = await lineUnder(ON_CROPS_LINE);

    pressOn(line, ON_CROPS_LINE);

    await expectOneSownPlant();
    expect(
      screen.getByRole('button', { name: /^Albahaca en 50, 100 centímetros/ })
    ).toBeInTheDocument();
  });

  it.each([
    [
      'with the select tool after releasing the plant',
      async (crops: readonly LayoutCrop[]) => {
        const user = await openSowing(crops);
        await user.keyboard('v');
        return user;
      }
    ],
    [
      'with the individual brush and no plant chosen',
      async (crops: readonly LayoutCrop[]) => {
        const user = await openLayoutPlanting([bed(crops)]);
        await user.keyboard('p');
        return user;
      }
    ]
  ])('opens the association inspection %s', async (_state, open) => {
    vi.mocked(getPlantRelationsForPlants).mockResolvedValue([
      beneficial('plant-1', 'plant-3')
    ]);
    const user = await open([pepper, tomato]);
    const [line] = await screen.findAllByRole('button', {
      name: /^Asociación simbiótica/
    });

    await user.click(line);

    expect(line).toHaveAttribute('pointer-events', 'stroke');
    expect(
      await screen.findByRole('dialog', {
        name: 'Fundamento agronómico de la asociación'
      })
    ).toBeInTheDocument();
  });

  it('sows with the brush when the stroke starts on the preview line', async () => {
    await openSowing([pepper]);
    tapCanvas({ clientX: 10, clientY: 10 });
    const line = await lineUnder(ON_PREVIEW_LINE);

    pressOn(line, ON_PREVIEW_LINE);

    await expectOneSownPlant();
  });
});
