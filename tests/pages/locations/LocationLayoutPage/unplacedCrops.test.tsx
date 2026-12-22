import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import LocationLayoutPage from '../../../../src/pages/locations/LocationLayoutPage/LocationLayoutPage';
import { getLocationLayout } from '../../../../src/services/locations.service';
import {
  batchRemovePlantInstances,
  batchUpdatePlantInstances
} from '../../../../src/services/plantInstances.service';
import { getPlantRelationsForPlants } from '../../../../src/services/plantRelations.service';
import { getPlantsByIds } from '../../../../src/services/plants.service';
import type { LayoutCrop } from '../../../../src/types/Location/LocationLayout';
import { VALID_TEST_TOKEN } from '../../../fixtures/auth/authFixtures';
import {
  buildLayoutCrop,
  buildLocationLayout,
  buildPlacedBed
} from '../../../fixtures/locations/buildLocationLayout';
import { omitKeys } from '../../../fixtures/omitKeys';
import { buildBatchPlantRelation } from '../../../fixtures/plantRelations/buildPlantRelation';
import {
  restorePointerCapture,
  stubPointerCapture
} from '../../../test-utils/pointerCapture';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';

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

vi.mock('../../../../src/services/plants.service', () => ({
  getPlantsByIds: vi.fn(),
  getPlantList: vi.fn().mockResolvedValue({
    data: [],
    pagination: { page: 1, limit: 50, totalPages: 1, totalItems: 0 }
  })
}));

vi.mock(
  '../../../../src/services/plantInstances.service',
  async (importOriginal) => ({
    ...(await importOriginal<
      typeof import('../../../../src/services/plantInstances.service')
    >()),
    batchPlacePlantInstances: vi.fn().mockResolvedValue({ data: [] }),
    batchRemovePlantInstances: vi.fn().mockResolvedValue(undefined),
    batchUpdatePlantInstances: vi.fn().mockResolvedValue({ data: [] })
  })
);

vi.mock('../../../../src/services/plantRelations.service', () => ({
  getPlantRelationsForPlants: vi.fn().mockResolvedValue([])
}));

const mockedGetLocationLayout = vi.mocked(getLocationLayout);
const mockedGetPlantsByIds = vi.mocked(getPlantsByIds);
const mockedBatchUpdate = vi.mocked(batchUpdatePlantInstances);
const mockedBatchRemove = vi.mocked(batchRemovePlantInstances);
const originalDOMPoint = globalThis.DOMPoint;

const PATH = '/locations/:id/layout';
const ROUTE = '/locations/loc-1/layout';
const BED_ID = '22222222-2222-4222-8222-222222222221';
const TOMATO_ID = '44444444-4444-4444-8444-444444444441';
const BASIL_ID = '44444444-4444-4444-8444-444444444442';
const MINT_ID = '44444444-4444-4444-8444-444444444443';

const tomato = buildLayoutCrop({
  id: TOMATO_ID,
  plantId: 'plant-1',
  position: { x: 60, y: 180 },
  version: 3
});
const basil = omitKeys(
  buildLayoutCrop({ id: BASIL_ID, plantId: 'plant-2', version: 5 }),
  ['position']
);
const mint = omitKeys(
  buildLayoutCrop({ id: MINT_ID, plantId: 'plant-3', version: 2 }),
  ['position']
);

const PLANT_NAMES: Readonly<Record<string, string>> = {
  'plant-1': 'Tomate',
  'plant-2': 'Albahaca',
  'plant-3': 'Menta'
};

function stubIdentityCanvasGeometry(): void {
  class IdentityDOMPoint {
    x: number;
    y: number;
    constructor(x = 0, y = 0) {
      this.x = x;
      this.y = y;
    }
    matrixTransform(): { x: number; y: number } {
      return { x: this.x, y: this.y };
    }
  }
  globalThis.DOMPoint = IdentityDOMPoint as unknown as typeof DOMPoint;
  Object.defineProperty(SVGElement.prototype, 'getScreenCTM', {
    configurable: true,
    value: () => ({ inverse: () => ({}) })
  });
}

function serveLayout(crops: readonly LayoutCrop[]): void {
  mockedGetLocationLayout.mockResolvedValue({
    layout: buildLocationLayout({
      placedBeds: [
        buildPlacedBed({
          id: BED_ID,
          position: { x: 0, y: 0 },
          rotation: 0,
          crops
        })
      ]
    }),
    etag: '"1"'
  });
}

function servePlants(): void {
  mockedGetPlantsByIds.mockImplementation((ids) =>
    Promise.resolve(
      new Map(
        ids.map((id) => [
          id,
          {
            id,
            identity: { name: { primary: PLANT_NAMES[id] } },
            traits: { spacingCm: { min: 20 } }
          }
        ])
      ) as Awaited<ReturnType<typeof getPlantsByIds>>
    )
  );
}

function renderPage(crops: readonly LayoutCrop[]) {
  serveLayout(crops);
  renderWithProviders(<LocationLayoutPage />, {
    path: PATH,
    route: ROUTE,
    initialToken: VALID_TEST_TOKEN
  });
  return userEvent.setup();
}

async function openPlanting(crops: readonly LayoutCrop[]) {
  const user = renderPage(crops);
  await user.click(await screen.findByRole('radio', { name: 'Sembrar' }));
  await screen.findByRole('button', { name: /^Tomate/ });
  return user;
}

function unplacedList(): HTMLElement {
  return screen.getByRole('region', { name: 'Cultivos sin sitio' });
}

function tapCanvasAt(clientX: number, clientY: number): void {
  const canvas = screen.getByRole('graphics-document', {
    name: /Plano a escala/
  });
  const pointer = { pointerId: 1, pointerType: 'mouse', clientX, clientY };
  fireEvent.pointerDown(canvas, pointer);
  fireEvent.pointerUp(canvas, pointer);
}

type User = ReturnType<typeof userEvent.setup>;

async function selectFromList(user: User, plant: string): Promise<void> {
  await user.click(
    within(unplacedList()).getByRole('button', { name: `Seleccionar ${plant}` })
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getPlantRelationsForPlants).mockResolvedValue([]);
  servePlants();
  stubPointerCapture();
  stubIdentityCanvasGeometry();
});

afterEach(() => {
  restorePointerCapture();
  globalThis.DOMPoint = originalDOMPoint;
  Reflect.deleteProperty(SVGElement.prototype, 'getScreenCTM');
});

describe('LocationLayoutPage - unplaced crops', () => {
  it('does not paint an unplaced crop on the bed', async () => {
    await openPlanting([tomato, basil]);

    expect(
      screen.queryByRole('button', { name: /^Albahaca/ })
    ).not.toBeInTheDocument();
  });

  it('lists the unplaced crops of the bed in planting mode', async () => {
    await openPlanting([tomato, basil]);

    const group = within(unplacedList()).getByRole('group', {
      name: 'Bancal Tomates 1'
    });
    expect(within(group).getByText('Albahaca')).toBeInTheDocument();
  });

  it('marks the place button of the crop being placed', async () => {
    const user = await openPlanting([tomato, basil, mint]);
    const placeBasil = within(unplacedList()).getByRole('button', {
      name: 'Colocar Albahaca'
    });
    const placeMint = within(unplacedList()).getByRole('button', {
      name: 'Colocar Menta'
    });

    await user.click(placeBasil);

    expect(placeBasil).toHaveAttribute('aria-pressed', 'true');
    expect(placeMint).toHaveAttribute('aria-pressed', 'false');
  });

  it('moves the pressed mark to another crop when placing it instead', async () => {
    const user = await openPlanting([tomato, basil, mint]);
    const list = within(unplacedList());

    await user.click(list.getByRole('button', { name: 'Colocar Albahaca' }));
    await user.click(list.getByRole('button', { name: 'Colocar Menta' }));

    expect(
      list.getByRole('button', { name: 'Colocar Albahaca' })
    ).toHaveAttribute('aria-pressed', 'false');
    expect(list.getByRole('button', { name: 'Colocar Menta' })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
  });

  it('releases the place button when Escape cancels the placement', async () => {
    const user = await openPlanting([tomato, basil, mint]);
    const placeBasil = within(unplacedList()).getByRole('button', {
      name: 'Colocar Albahaca'
    });
    await user.click(placeBasil);

    await user.keyboard('{Escape}');

    expect(placeBasil).toHaveAttribute('aria-pressed', 'false');
  });

  it('cancels the placement when its place button is pressed again', async () => {
    const user = await openPlanting([tomato, basil, mint]);
    const placeBasil = within(unplacedList()).getByRole('button', {
      name: 'Colocar Albahaca'
    });
    await user.click(placeBasil);

    await user.click(placeBasil);
    tapCanvasAt(11, 11);

    expect(placeBasil).toHaveAttribute('aria-pressed', 'false');
    expect(
      screen.queryByRole('button', { name: /^Albahaca/ })
    ).not.toBeInTheDocument();
    expect(within(unplacedList()).getByText('Albahaca')).toBeInTheDocument();
  });

  it('keeps the place button pressed after a rejected placement', async () => {
    const user = await openPlanting([tomato, basil, mint]);
    await user.click(
      within(unplacedList()).getByRole('button', { name: 'Colocar Albahaca' })
    );

    tapCanvasAt(62, 182);

    expect(
      within(unplacedList()).getByRole('button', { name: 'Colocar Albahaca' })
    ).toHaveAttribute('aria-pressed', 'true');
  });

  it('ends the placement once the crop is placed, so undoing it leaves the button released', async () => {
    const user = await openPlanting([tomato, basil, mint]);
    await user.click(
      within(unplacedList()).getByRole('button', { name: 'Colocar Albahaca' })
    );
    tapCanvasAt(11, 11);
    await screen.findByRole('button', { name: /^Albahaca/ });

    await user.click(screen.getByRole('button', { name: 'Deshacer' }));

    expect(
      within(unplacedList()).getByRole('button', { name: 'Colocar Albahaca' })
    ).toHaveAttribute('aria-pressed', 'false');
  });

  it('places an unplaced crop next to the origin without a phantom collision', async () => {
    const user = await openPlanting([tomato, basil, mint]);

    await user.click(
      within(unplacedList()).getByRole('button', { name: 'Colocar Albahaca' })
    );
    tapCanvasAt(11, 11);

    expect(
      await screen.findByRole('button', { name: /^Albahaca/ })
    ).toBeInTheDocument();
    expect(
      within(unplacedList()).queryByText('Albahaca')
    ).not.toBeInTheDocument();
  });

  it('does not place an unplaced crop over the frame of another crop', async () => {
    const user = await openPlanting([tomato, basil]);

    await user.click(
      within(unplacedList()).getByRole('button', { name: 'Colocar Albahaca' })
    );
    tapCanvasAt(62, 182);

    expect(
      screen.queryByRole('button', { name: /^Albahaca/ })
    ).not.toBeInTheDocument();
    expect(within(unplacedList()).getByText('Albahaca')).toBeInTheDocument();
  });

  it('does not place an unplaced crop on the node of another crop', async () => {
    const user = await openPlanting([tomato, basil]);
    await user.click(
      within(unplacedList()).getByRole('button', { name: 'Colocar Albahaca' })
    );

    const pointer = {
      pointerId: 1,
      pointerType: 'mouse',
      clientX: 60,
      clientY: 180
    };
    const node = screen.getByRole('button', { name: /^Tomate/ });
    fireEvent.pointerDown(node, pointer);
    fireEvent.pointerUp(node, pointer);

    expect(
      screen.queryByRole('button', { name: /^Albahaca/ })
    ).not.toBeInTheDocument();
    expect(within(unplacedList()).getByText('Albahaca')).toBeInTheDocument();
  });

  it('places an unplaced crop when the press lands on an association line', async () => {
    vi.mocked(getPlantRelationsForPlants).mockResolvedValue([
      buildBatchPlantRelation({
        sourcePlantId: 'plant-3',
        targetPlantId: 'plant-1',
        source: { scope: 'plant', value: 'plant-3' },
        target: { scope: 'plant', value: 'plant-1' },
        proximity: { minDistanceCm: 0, maxDistanceCm: 150 }
      })
    ]);
    const placedMint = buildLayoutCrop({
      id: MINT_ID,
      plantId: 'plant-3',
      position: { x: 60, y: 80 },
      version: 2
    });
    const user = await openPlanting([tomato, placedMint, basil]);
    await user.click(
      within(unplacedList()).getByRole('button', { name: 'Colocar Albahaca' })
    );
    const [line] = await screen.findAllByRole('button', {
      name: /^Asociación simbiótica/
    });
    const canvas = screen.getByRole('graphics-document', {
      name: /Plano a escala/
    });
    const pointer = {
      pointerId: 1,
      pointerType: 'mouse',
      clientX: 60,
      clientY: 130
    };

    fireEvent.pointerDown(line, pointer);
    fireEvent.pointerUp(canvas, pointer);
    fireEvent.click(canvas, pointer);

    expect(
      await screen.findByRole('button', { name: /^Albahaca en 60, 130/ })
    ).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('saves the placed crop with its position', async () => {
    const user = await openPlanting([tomato, basil]);
    await user.click(
      within(unplacedList()).getByRole('button', { name: 'Colocar Albahaca' })
    );
    tapCanvasAt(30, 30);

    await user.click(
      screen.getAllByRole('button', { name: /^Guardar cambios/ })[0]
    );

    await waitFor(() => expect(mockedBatchUpdate).toHaveBeenCalledTimes(1));
    expect(mockedBatchUpdate.mock.calls[0][0].items).toEqual([
      expect.objectContaining({
        id: BASIL_ID,
        position: { x: 30, y: 30 }
      })
    ]);
  });

  it('adds the unplaced crops count to the bed label in view mode', async () => {
    renderPage([tomato, basil, mint]);

    expect(
      await screen.findByRole('button', { name: /· 2 sin sitio$/ })
    ).toBeInTheDocument();
  });
});

describe('LocationLayoutPage - selecting unplaced crops from their list', () => {
  it('counts the selected unplaced crop in the selection bar', async () => {
    const user = await openPlanting([tomato, basil]);

    await selectFromList(user, 'Albahaca');

    expect(
      screen.getByRole('combobox', { name: 'Estado de Albahaca' })
    ).toBeInTheDocument();
  });

  it('removes a retired unplaced crop from the list', async () => {
    const user = await openPlanting([tomato, basil]);
    await selectFromList(user, 'Albahaca');

    await user.click(
      screen.getByRole('button', { name: 'Retirar del bancal (fin de ciclo)' })
    );
    const dialog = screen.getByRole('dialog');
    await user.click(within(dialog).getByRole('radio', { name: 'Muerto' }));
    await user.click(
      within(dialog).getByRole('button', { name: 'Retirar del bancal' })
    );

    expect(
      screen.queryByRole('region', { name: 'Cultivos sin sitio' })
    ).not.toBeInTheDocument();
    expect(mockedBatchRemove).not.toHaveBeenCalled();
  });

  it('shows the new status of an unplaced crop in the list', async () => {
    const user = await openPlanting([tomato, basil]);
    await selectFromList(user, 'Albahaca');

    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Estado de Albahaca' }),
      'planted'
    );

    expect(within(unplacedList()).getByText('Plantado')).toBeInTheDocument();
  });

  it('names the unplaced crop in the reminder', async () => {
    const user = await openPlanting([tomato, basil]);
    await selectFromList(user, 'Albahaca');

    await user.click(
      screen.getByRole('button', { name: 'Crear recordatorio' })
    );

    expect(
      within(screen.getByRole('dialog')).getAllByText(/Albahaca/).length
    ).toBeGreaterThan(0);
  });

  it('blocks the duplication of a selection with an unplaced crop', async () => {
    const user = await openPlanting([tomato, basil]);

    await selectFromList(user, 'Albahaca');

    const duplicate = screen.getByRole('button', { name: /^Duplicar/ });
    expect(duplicate).toHaveAttribute('aria-disabled', 'true');
    expect(duplicate).toHaveAccessibleDescription(
      'Coloca los cultivos sin sitio antes de duplicarlos'
    );
  });
});
