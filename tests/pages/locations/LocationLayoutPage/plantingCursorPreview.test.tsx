import { screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  batchPlacePlantInstances,
  batchRemovePlantInstances,
  batchUpdatePlantInstances
} from '../../../../src/services/plantInstances.service';
import { getPlantRelationsForPlants } from '../../../../src/services/plantRelations.service';
import { getPlantsByIds } from '../../../../src/services/plants.service';
import type { PlacedBedSummary } from '../../../../src/types/Location/LocationLayout';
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
const OTHER_BED_ID = '22222222-2222-4222-8222-222222222222';

const pepper = buildLayoutCrop({
  id: '44444444-4444-4444-8444-444444444441',
  plantId: 'plant-3',
  position: { x: 50, y: 50 },
  growthStatus: 'planted',
  version: 1
});

function bed(
  overrides: Partial<PlacedBedSummary> & Pick<PlacedBedSummary, 'id'>
): PlacedBedSummary {
  return buildPlacedBed({
    bedType: 'in_ground',
    position: { x: 0, y: 0 },
    rotation: 0,
    crops: [],
    ...overrides
  });
}

async function openIndividualBrush(
  placedBeds: readonly PlacedBedSummary[] = [bed({ id: BED_ID })]
) {
  const user = await openLayoutPlanting(placedBeds);
  await chooseCatalogPlant(user, 'Albahaca');
  await user.keyboard('p');
  tapCanvas({ clientX: 10, clientY: 10 });
  return user;
}

function readsOf(
  read: (ids: readonly string[]) => unknown,
  plantId: string
): number {
  return vi.mocked(read).mock.calls.filter(([ids]) => ids.includes(plantId))
    .length;
}

function statusTexts(): readonly string[] {
  return screen.queryAllByRole('status').map((node) => node.textContent ?? '');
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

describe('LocationLayoutPage - cursor preview with the individual brush', () => {
  it('shows the active plant under the mouse', async () => {
    await openIndividualBrush();

    hoverCanvas();

    expect(cursorLayer()).not.toBeNull();
    expect(cursorMarks()[0]?.getAttribute('transform')).toBe(
      'translate(60 60)'
    );
  });

  it('follows the mouse', async () => {
    await openIndividualBrush();
    hoverCanvas();

    hoverCanvas({ clientX: 70, clientY: 80 });

    expect(cursorMarks()[0]?.getAttribute('transform')).toBe(
      'translate(70 80)'
    );
  });

  it('sows the plant at the centre of the preview', async () => {
    await openIndividualBrush();
    hoverCanvas();

    tapCanvas();

    expect(
      await screen.findByRole('button', { name: 'Guardar cambios (1)' })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /^Albahaca en 60, 60 centímetros/ })
    ).toBeInTheDocument();
    expect(cursorMarks()[0]?.getAttribute('transform')).toBe(
      'translate(60 60)'
    );
  });

  it('shows no error toast when sowing a free preview', async () => {
    await openIndividualBrush();
    hoverCanvas();
    expect(cursorMarks().map(isCollidingMark)).toEqual([false]);

    tapCanvas();

    expect(
      await screen.findByRole('button', { name: 'Guardar cambios (1)' })
    ).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('announces nothing while the preview moves', async () => {
    await openIndividualBrush();
    const before = statusTexts();

    hoverCanvas({ clientX: 40, clientY: 40 });
    hoverCanvas({ clientX: 50, clientY: 60 });
    hoverCanvas({ clientX: 60, clientY: 80 });

    expect(cursorLayer()).not.toBeNull();
    expect(statusTexts()).toEqual(before);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('previews over another bed once the first click activates it', async () => {
    const user = await openLayoutPlanting([
      bed({ id: BED_ID }),
      bed({
        id: OTHER_BED_ID,
        name: 'Bancal Lechugas',
        width: 100,
        height: 100,
        position: { x: 300, y: 0 }
      })
    ]);
    await chooseCatalogPlant(user, 'Albahaca');
    tapCanvas();
    await user.keyboard('p');
    const onOtherBed = { clientX: 350, clientY: 50 };

    hoverCanvas(onOtherBed);
    expect(cursorLayer()).toBeNull();

    tapCanvas(onOtherBed);
    expect(
      screen.getByRole('button', { name: /Bancal Lechugas,/ })
    ).toHaveAttribute('aria-pressed', 'true');
    expect(
      screen.queryByRole('button', { name: /^Guardar cambios \(/ })
    ).not.toBeInTheDocument();

    hoverCanvas(onOtherBed);
    expect(cursorLayer()?.getAttribute('transform')).toBe(
      'translate(300 0) rotate(0)'
    );
  });

  it('reads each new plant once for the associations and writes nothing', async () => {
    const user = await openIndividualBrush();
    hoverCanvas();
    await waitFor(() =>
      expect(readsOf(getPlantRelationsForPlants, 'plant-2')).toBe(1)
    );
    hoverCanvas({ clientX: 70, clientY: 70 });
    hoverCanvas({ clientX: 80, clientY: 80 });

    await user.click(screen.getByRole('button', { name: 'Cambiar planta' }));
    await user.clear(screen.getByPlaceholderText('Busca por nombre o especie'));
    await chooseCatalogPlant(user, 'Tomate Corazón de Buey');
    hoverCanvas({ clientX: 40, clientY: 40 });

    await waitFor(() =>
      expect(readsOf(getPlantRelationsForPlants, 'plant-1')).toBe(1)
    );
    expect(readsOf(getPlantsByIds, 'plant-1')).toBe(1);
    expect(readsOf(getPlantsByIds, 'plant-2')).toBe(1);
    expect(readsOf(getPlantRelationsForPlants, 'plant-2')).toBe(1);
    expect(batchPlacePlantInstances).not.toHaveBeenCalled();
    expect(batchRemovePlantInstances).not.toHaveBeenCalled();
    expect(batchUpdatePlantInstances).not.toHaveBeenCalled();
    expect(
      screen.queryByRole('button', { name: /^Guardar cambios \(/ })
    ).not.toBeInTheDocument();
  });

  it('marks a colliding preview and keeps the draft on click', async () => {
    await openIndividualBrush([bed({ id: BED_ID, crops: [pepper] })]);
    await screen.findByRole('button', { name: /^Pimiento en 50, 50/ });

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
});
