import { screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { getBedForEdit } from '../../../../src/services/beds.service';
import { getPlantRelationsForPlants } from '../../../../src/services/plantRelations.service';
import { buildBed } from '../../../fixtures/beds/buildBed';
import {
  buildLayoutCrop,
  buildPlacedBed
} from '../../../fixtures/locations/buildLocationLayout';
import { MODE_NAMES, type ModeName } from '../../../fixtures/layoutModeNames';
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

type User = Awaited<ReturnType<typeof openLayoutPlanting>>;

const FREE_POINT = { clientX: 90, clientY: 150 };

const bed = buildPlacedBed({
  bedType: 'in_ground',
  position: { x: 0, y: 0 },
  rotation: 0,
  crops: [
    buildLayoutCrop({
      plantId: 'plant-3',
      position: { x: 50, y: 50 },
      growthStatus: 'planted',
      version: 1
    })
  ]
});

function openSowing(): Promise<User> {
  return openLayoutPlanting([bed]);
}

async function goTo(user: User, mode: ModeName): Promise<void> {
  await user.click(screen.getByRole('radio', { name: mode }));
}

async function visitReadMode(user: User): Promise<void> {
  await goTo(user, MODE_NAMES.read);
  expect(screen.getByRole('radio', { name: MODE_NAMES.read })).toBeChecked();
  await goTo(user, MODE_NAMES.plants);
}

function bedButton(): HTMLElement {
  return screen.getByRole('button', { name: /^Bancal Bancal Tomates 1,/ });
}

function toolButton(name: RegExp): HTMLElement {
  return screen.getByRole('button', { name });
}

const SELECT_TOOL = /^Seleccionar y mover en grupo/;
const BRUSH_TOOL = /^Brochas de siembra/;

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getBedForEdit).mockImplementation(async (id) => ({
    bed: buildBed({ id }),
    etag: '"bed"'
  }));
  vi.mocked(getPlantRelationsForPlants).mockResolvedValue([]);
  stubPointerCapture();
  stubIdentityCanvasGeometry();
});

afterEach(() => {
  restorePointerCapture();
  restoreCanvasGeometry();
});

describe('LocationLayoutPage - state shared between modes', () => {
  it('keeps the bed selected in read mode when positioning and sowing', async () => {
    const user = await openSowing();
    await goTo(user, MODE_NAMES.read);
    expect(bedButton()).toHaveAttribute('aria-pressed', 'false');
    tapCanvas({}, bedButton());
    expect(bedButton()).toHaveAttribute('aria-pressed', 'true');

    await goTo(user, MODE_NAMES.position);
    expect(bedButton()).toHaveAttribute('aria-pressed', 'true');

    await goTo(user, MODE_NAMES.plants);
    expect(bedButton()).toHaveAttribute('aria-pressed', 'true');
  });

  it('returns with the select tool after visiting read mode', async () => {
    const user = await openSowing();
    await user.click(toolButton(BRUSH_TOOL));
    expect(toolButton(BRUSH_TOOL)).toHaveAttribute('aria-pressed', 'true');

    await visitReadMode(user);

    expect(toolButton(SELECT_TOOL)).toHaveAttribute('aria-pressed', 'true');
    expect(toolButton(BRUSH_TOOL)).toHaveAttribute('aria-pressed', 'false');
  });

  it('keeps the double row pattern after visiting read mode', async () => {
    const user = await openSowing();
    await user.click(toolButton(BRUSH_TOOL));
    await user.click(toolButton(/^Doble hilera$/));

    await visitReadMode(user);
    await user.click(toolButton(BRUSH_TOOL));

    expect(toolButton(/^Doble hilera$/)).toHaveAttribute(
      'aria-pressed',
      'true'
    );
  });

  it('releases the chosen plant after visiting read mode', async () => {
    const user = await openSowing();
    await chooseCatalogPlant(user, 'Albahaca');
    const placing = screen.getByRole('group', { name: 'Colocar Albahaca' });

    await visitReadMode(user);
    await user.type(
      await screen.findByPlaceholderText('Busca por nombre o especie'),
      'Albahaca'
    );

    expect(
      await screen.findByRole('button', { name: 'Sembrar Albahaca' })
    ).toHaveAttribute('aria-pressed', 'false');
    expect(placing).not.toBeInTheDocument();
  });

  it('clears the selected crops after visiting read mode', async () => {
    const user = await openSowing();
    const pepper = { name: /^Pimiento/ };
    await user.click(toolButton(SELECT_TOOL));
    await user.click(await screen.findByRole('button', pepper));
    expect(screen.getByRole('button', pepper)).toHaveAttribute(
      'aria-pressed',
      'true'
    );

    await visitReadMode(user);

    expect(screen.getByRole('button', pepper)).toHaveAttribute(
      'aria-pressed',
      'false'
    );
  });

  it('does not bring back the plant released by the select tool', async () => {
    const user = await openSowing();
    await chooseCatalogPlant(user, 'Albahaca');
    tapCanvas(FREE_POINT);

    await user.click(toolButton(SELECT_TOOL));
    expect(toolButton(/^Sembrar Albahaca$/)).toHaveAttribute(
      'aria-pressed',
      'false'
    );
    await user.click(toolButton(BRUSH_TOOL));
    tapCanvas(FREE_POINT);

    expect(
      await screen.findByText('Elige primero una planta del catálogo')
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /^Guardar cambios \(/ })
    ).not.toBeInTheDocument();
  });
});
