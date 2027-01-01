import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import LocationLayoutPage from '../../../../src/pages/locations/LocationLayoutPage/LocationLayoutPage';
import { getLocationLayout } from '../../../../src/services/locations.service';
import {
  getBedForEdit,
  getBedList
} from '../../../../src/services/beds.service';
import {
  batchUpdatePlantInstances,
  transplantPlantInstances
} from '../../../../src/services/plantInstances.service';
import { getPlantRelationsForPlants } from '../../../../src/services/plantRelations.service';
import { getPlantsByIds } from '../../../../src/services/plants.service';
import { cultivationLogKeys } from '../../../../src/shared/reactQuery/cultivationLogKeys';
import type { Bed, BedType } from '../../../../src/types/Bed/Bed';
import type {
  LayoutCrop,
  PlacedBedSummary
} from '../../../../src/types/Location/LocationLayout';
import { VALID_TEST_TOKEN } from '../../../fixtures/auth/authFixtures';
import { buildBed } from '../../../fixtures/beds/buildBed';
import { omitKeys } from '../../../fixtures/omitKeys';
import { buildBatchPlantRelation } from '../../../fixtures/plantRelations/buildPlantRelation';
import {
  buildLayoutCrop,
  buildLocationLayout,
  buildPlacedBed,
  buildUnplacedBed
} from '../../../fixtures/locations/buildLocationLayout';
import { MODE_NAMES } from '../../../fixtures/layoutModeNames';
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
    getAllPlantInstancesByBeds: vi.fn().mockResolvedValue({ data: [] }),
    batchRemovePlantInstances: vi.fn().mockResolvedValue(undefined),
    batchUpdatePlantInstances: vi.fn().mockResolvedValue({ data: [] }),
    transplantPlantInstances: vi.fn()
  })
);

vi.mock('../../../../src/services/plantRelations.service', () => ({
  getPlantRelationsForPlants: vi.fn().mockResolvedValue([])
}));

const mockedGetLocationLayout = vi.mocked(getLocationLayout);
const mockedGetPlantsByIds = vi.mocked(getPlantsByIds);
const mockedGetBedForEdit = vi.mocked(getBedForEdit);
const mockedGetBedList = vi.mocked(getBedList);
const mockedBatchUpdate = vi.mocked(batchUpdatePlantInstances);
const mockedTransplant = vi.mocked(transplantPlantInstances);
const originalDOMPoint = globalThis.DOMPoint;

const PATH = '/locations/:id/layout';
const ROUTE = '/locations/loc-1/layout';
const SEEDBED_ID = '22222222-2222-4222-8222-222222222221';
const TARGET_ID = '22222222-2222-4222-8222-222222222222';
const DEAD_BED_ID = '22222222-2222-4222-8222-222222222223';
const TRAY_ID = '33333333-3333-4333-8333-333333333331';
const LETTUCE_ID = '44444444-4444-4444-8444-444444444441';
const ONION_ID = '44444444-4444-4444-8444-444444444442';
const PEPPER_ID = '44444444-4444-4444-8444-444444444443';
const DEAD_ID = '44444444-4444-4444-8444-444444444444';
const LATE_ID = '44444444-4444-4444-8444-444444444445';
const TODAY = '2026-12-21';

const PLANT_NAMES: Readonly<Record<string, string>> = {
  'plant-1': 'Lechuga',
  'plant-2': 'Cebolla',
  'plant-3': 'Pimiento',
  'plant-4': 'Tomate',
  'plant-5': 'Rabanito'
};

const lettuce = buildLayoutCrop({
  id: LETTUCE_ID,
  plantId: 'plant-1',
  position: { x: 20, y: 20 },
  version: 3,
  enteredAt: '2026-12-01'
});
const onion = buildLayoutCrop({
  id: ONION_ID,
  plantId: 'plant-2',
  position: { x: 60, y: 60 },
  version: 4,
  enteredAt: '2026-12-05'
});
const pepper = buildLayoutCrop({
  id: PEPPER_ID,
  plantId: 'plant-3',
  position: { x: 70, y: 70 },
  version: 1
});
const deadTomato = buildLayoutCrop({
  id: DEAD_ID,
  plantId: 'plant-4',
  position: { x: 50, y: 50 },
  growthStatus: 'dead'
});
const lateRadish = buildLayoutCrop({
  id: LATE_ID,
  plantId: 'plant-5',
  position: { x: 30, y: 80 },
  enteredAt: '2026-12-30'
});

function bed(
  id: string,
  name: string,
  x: number,
  bedType: PlacedBedSummary['bedType'],
  crops: readonly LayoutCrop[]
): PlacedBedSummary {
  return buildPlacedBed({
    id,
    name,
    width: 100,
    height: 100,
    position: { x, y: 0 },
    rotation: 0,
    bedType,
    crops
  });
}

interface Garden {
  readonly seedbed?: readonly LayoutCrop[];
  readonly target?: readonly LayoutCrop[];
  readonly deadBed?: readonly LayoutCrop[];
}

function layoutOf(garden: Garden) {
  return buildLocationLayout({
    placedBeds: [
      bed(
        SEEDBED_ID,
        'Semillero',
        0,
        'seedbed',
        garden.seedbed ?? [lettuce, onion]
      ),
      bed(
        TARGET_ID,
        'Bancal grande',
        200,
        'raised_bed',
        garden.target ?? [pepper]
      ),
      bed(
        DEAD_BED_ID,
        'Bancal viejo',
        400,
        'raised_bed',
        garden.deadBed ?? [deadTomato]
      )
    ],
    unplacedBeds: [buildUnplacedBed({ id: TRAY_ID, name: 'Bandeja' })]
  });
}

function apiBed(
  id: string,
  name: string,
  bedType: BedType,
  position: { x: number; y: number } | null
): Bed {
  return buildBed({
    id,
    name,
    bedType,
    locationId: 'loc-1',
    location: { id: 'loc-1', name: 'Huerto de casa' },
    position
  });
}

const API_BEDS = [
  apiBed(SEEDBED_ID, 'Semillero', 'seedbed', { x: 0, y: 0 }),
  apiBed(TARGET_ID, 'Bancal grande', 'raised_bed', { x: 200, y: 0 }),
  apiBed(DEAD_BED_ID, 'Bancal viejo', 'raised_bed', { x: 400, y: 0 }),
  apiBed(TRAY_ID, 'Bandeja', 'raised_bed', null)
];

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

type User = ReturnType<typeof userEvent.setup>;

async function openSelection(garden: Garden = {}) {
  mockedGetLocationLayout.mockResolvedValue({
    layout: layoutOf(garden),
    etag: '"1"'
  });
  const view = renderWithProviders(<LocationLayoutPage />, {
    path: PATH,
    route: ROUTE,
    initialToken: VALID_TEST_TOKEN
  });
  const user = userEvent.setup();
  await user.click(
    await screen.findByRole('radio', { name: MODE_NAMES.plants })
  );
  await user.click(
    screen.getByRole('button', { name: /^Seleccionar y mover/ })
  );
  await screen.findByRole('button', { name: /^Lechuga/ });
  return { user, queryClient: view.queryClient };
}

async function select(user: User, ...names: readonly string[]): Promise<void> {
  const [first, ...rest] = names;
  await user.click(
    screen.getByRole('button', { name: new RegExp(`^${first}`) })
  );
  for (const name of rest) {
    await user.keyboard('{Shift>}');
    await user.click(
      screen.getByRole('button', { name: new RegExp(`^${name}`) })
    );
    await user.keyboard('{/Shift}');
  }
}

function transplantButton(): HTMLElement {
  return screen.getByRole('button', { name: 'Trasplantar' });
}

async function openDialog(user: User): Promise<HTMLElement> {
  await user.click(transplantButton());
  const dialog = await screen.findByRole('dialog');
  await within(dialog).findByRole('radiogroup', { name: 'Bancal de destino' });
  return dialog;
}

async function chooseTarget(user: User, dialog: HTMLElement): Promise<void> {
  await user.click(
    within(dialog).getByRole('radio', { name: 'Bancal grande' })
  );
}

async function startPlacing(user: User): Promise<void> {
  const dialog = await openDialog(user);
  await chooseTarget(user, dialog);
  await user.click(
    within(dialog).getByRole('button', { name: 'Colocar en el plano' })
  );
}

function canvas(): Element {
  return screen.getByRole('graphics-document', { name: /Plano a escala/ });
}

function tapCanvasAt(clientX: number, clientY: number): void {
  const pointer = { pointerId: 1, pointerType: 'mouse', clientX, clientY };
  fireEvent.pointerDown(canvas(), pointer);
  fireEvent.pointerUp(canvas(), pointer);
}

function dragCanvas(
  from: { x: number; y: number },
  to: { x: number; y: number }
): void {
  const pointer = { pointerId: 1, pointerType: 'mouse' };
  fireEvent.pointerDown(canvas(), {
    ...pointer,
    clientX: from.x,
    clientY: from.y
  });
  fireEvent.pointerMove(canvas(), { ...pointer, clientX: to.x, clientY: to.y });
  fireEvent.pointerUp(canvas(), { ...pointer, clientX: to.x, clientY: to.y });
}

function placementBar(): HTMLElement {
  return screen.getByRole('toolbar', {
    name: 'Colocar el trasplante en Bancal grande'
  });
}

function confirmInBar(): HTMLElement {
  return within(placementBar()).getByRole('button', {
    name: 'Confirmar trasplante'
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getPlantRelationsForPlants).mockResolvedValue([]);
  mockedGetBedForEdit.mockImplementation(async (id) => ({
    bed: buildBed({ id }),
    etag: '"bed"'
  }));
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 21, 10, 0));
  servePlants();
  mockedGetBedList.mockResolvedValue(API_BEDS);
  stubPointerCapture();
  stubIdentityCanvasGeometry();
});

afterEach(() => {
  restorePointerCapture();
  globalThis.DOMPoint = originalDOMPoint;
  Reflect.deleteProperty(SVGElement.prototype, 'getScreenCTM');
  vi.useRealTimers();
});

describe('LocationLayoutPage - transplant button and dialog', () => {
  it('shows the transplant button with a selection', async () => {
    const { user } = await openSelection();

    await select(user, 'Lechuga');

    expect(transplantButton()).not.toHaveAttribute('aria-disabled');
  });

  it.each([
    ['only dead crops', 'Tomate', {}],
    ['only crops that enter after today', 'Rabanito', { deadBed: [lateRadish] }]
  ] as const)('blocks the button with %s', async (_label, plant, garden) => {
    const { user } = await openSelection(garden);

    await select(user, plant);

    expect(transplantButton()).toHaveAttribute('aria-disabled', 'true');
    expect(transplantButton()).toHaveAccessibleDescription(
      'Selecciona al menos un cultivo vivo que ya esté en su bancal'
    );
  });

  it('blocks the button with unsaved changes', async () => {
    const { user } = await openSelection();
    await select(user, 'Lechuga');

    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Estado de Lechuga' }),
      'planted'
    );

    expect(transplantButton()).toHaveAccessibleDescription(
      'Guarda o descarta los cambios antes de trasplantar'
    );
  });

  it('proposes the day of today', async () => {
    const { user } = await openSelection();
    await select(user, 'Lechuga');

    const dialog = await openDialog(user);

    expect(within(dialog).getByLabelText('Día del trasplante')).toHaveValue(
      TODAY
    );
  });

  it('offers only placed beds without selected crops, also with a dead one', async () => {
    const { user } = await openSelection({
      seedbed: [lettuce, deadTomato],
      deadBed: []
    });
    await select(user, 'Lechuga', 'Tomate');

    const dialog = await openDialog(user);

    const radios = within(dialog).getAllByRole('radio');
    expect(radios.map((radio) => radio.getAttribute('value'))).toEqual([
      TARGET_ID,
      DEAD_BED_ID
    ]);
  });

  it('tells that the move is logged as pricking out only while a seedbed is chosen', async () => {
    const { user } = await openSelection();
    await select(user, 'Pimiento');
    const dialog = await openDialog(user);
    const notice = () => within(dialog).queryByText('Se anotará como repicado');
    const choose = (name: RegExp) =>
      user.click(within(dialog).getByRole('radio', { name }));

    expect(notice()).not.toBeInTheDocument();
    await choose(/^Semillero/);
    expect(notice()).toBeVisible();
    await choose(/^Bancal viejo/);
    expect(notice()).not.toBeInTheDocument();
  });
});

describe('LocationLayoutPage - placing a transplant', () => {
  it('places the crops with a stroke and allows the confirmation', async () => {
    const { user } = await openSelection();
    await select(user, 'Lechuga', 'Cebolla');
    await startPlacing(user);

    dragCanvas({ x: 220, y: 20 }, { x: 280, y: 20 });

    expect(
      within(placementBar()).getByText('Todos colocados')
    ).toBeInTheDocument();
    expect(confirmInBar()).not.toHaveAttribute('aria-disabled');
  });

  it('keeps the crops that do not fit along a short line', async () => {
    const { user } = await openSelection();
    await select(user, 'Lechuga', 'Cebolla');
    await startPlacing(user);

    dragCanvas({ x: 215, y: 20 }, { x: 225, y: 20 });

    expect(
      within(placementBar()).getByText('Queda 1 por colocar')
    ).toBeInTheDocument();
    expect(confirmInBar()).not.toHaveAttribute('aria-disabled');
  });

  it('places the crops when the press lands on an association line', async () => {
    vi.mocked(getPlantRelationsForPlants).mockResolvedValue([
      buildBatchPlantRelation({
        sourcePlantId: 'plant-2',
        targetPlantId: 'plant-3',
        source: { scope: 'plant', value: 'plant-2' },
        target: { scope: 'plant', value: 'plant-3' },
        proximity: { minDistanceCm: 0, maxDistanceCm: 300 }
      })
    ]);
    const { user } = await openSelection();
    await select(user, 'Lechuga');
    await startPlacing(user);
    const [line] = await screen.findAllByRole('button', {
      name: /^Asociación simbiótica/
    });
    const pointer = {
      pointerId: 1,
      pointerType: 'mouse',
      clientX: 220,
      clientY: 68
    };

    fireEvent.pointerDown(line, pointer);
    fireEvent.pointerUp(canvas(), pointer);
    fireEvent.click(canvas(), pointer);

    expect(
      within(placementBar()).getByText('Todos colocados')
    ).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('marks a crop dragged onto another crop and blocks the confirmation', async () => {
    const { user } = await openSelection();
    await select(user, 'Lechuga');
    await startPlacing(user);
    tapCanvasAt(220, 20);

    dragCanvas({ x: 220, y: 20 }, { x: 268, y: 68 });

    expect(
      within(placementBar()).getByText('Lechuga choca con otro cultivo')
    ).toBeInTheDocument();
    expect(confirmInBar()).toHaveAttribute('aria-disabled', 'true');
  });

  it('sends the transplant with the positions in one request', async () => {
    mockedTransplant.mockResolvedValue([]);
    const { user } = await openSelection();
    await select(user, 'Lechuga');
    await startPlacing(user);
    tapCanvasAt(220, 20);

    await user.click(confirmInBar());

    await waitFor(() => expect(mockedTransplant).toHaveBeenCalledTimes(1));
    expect(mockedTransplant).toHaveBeenCalledWith({
      transplantedAt: TODAY,
      items: [
        {
          id: LETTUCE_ID,
          version: 3,
          bedId: TARGET_ID,
          position: { x: 20, y: 20 }
        }
      ]
    });
    expect(mockedBatchUpdate).not.toHaveBeenCalled();
  });
});

describe('LocationLayoutPage - patterns of a transplant', () => {
  const patternButton = (name: string) => screen.getByRole('button', { name });

  it('sends the positions of two rows after a stroke in double row', async () => {
    mockedTransplant.mockResolvedValue([]);
    const { user } = await openSelection();
    await select(user, 'Lechuga', 'Cebolla');
    await startPlacing(user);
    expect(patternButton('Hilera simple')).toHaveAttribute(
      'aria-pressed',
      'true'
    );

    await user.click(patternButton('Doble hilera'));
    dragCanvas({ x: 220, y: 30 }, { x: 280, y: 30 });
    await user.click(confirmInBar());

    expect(mockedTransplant).toHaveBeenCalledTimes(1);
    expect(
      mockedTransplant.mock.calls[0][0].items.map(({ position }) => position)
    ).toEqual([
      { x: 20, y: 19.5 },
      { x: 20, y: 40.5 }
    ]);
  });

  it('changes the pattern with its key', async () => {
    const { user } = await openSelection();
    await select(user, 'Lechuga');
    await startPlacing(user);
    expect(patternButton('Individual')).toHaveAttribute('aria-pressed', 'true');

    await user.keyboard('t');

    expect(patternButton('Tresbolillo (triangular)')).toHaveAttribute(
      'aria-pressed',
      'true'
    );
  });

  it('places nothing when the system interrupts the stroke', async () => {
    const { user } = await openSelection();
    await select(user, 'Lechuga', 'Cebolla');
    await startPlacing(user);
    const pointer = { pointerId: 1, pointerType: 'touch', clientY: 20 };

    fireEvent.pointerDown(canvas(), { ...pointer, clientX: 220 });
    fireEvent.pointerMove(canvas(), { ...pointer, clientX: 280 });
    fireEvent.pointerCancel(canvas(), { ...pointer, clientX: 280 });

    expect(
      within(placementBar()).getByText('Quedan 2 por colocar')
    ).toBeInTheDocument();
    expect(patternButton('Hilera simple')).toBeEnabled();
  });

  it('offers no patterns in a seedbed', async () => {
    const { user } = await openSelection();
    await select(user, 'Pimiento');
    const dialog = await openDialog(user);
    await user.click(within(dialog).getByRole('radio', { name: /^Semillero/ }));
    await user.click(
      within(dialog).getByRole('button', { name: 'Colocar en el plano' })
    );

    expect(
      screen.getByRole('toolbar', {
        name: 'Colocar el trasplante en Semillero'
      })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Hilera simple' })
    ).not.toBeInTheDocument();
  });
});

describe('LocationLayoutPage - transplanting without placing', () => {
  it('sends no position and shows the crop unplaced in the destination', async () => {
    mockedTransplant.mockResolvedValue([]);
    const { user, queryClient } = await openSelection();
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries');
    await select(user, 'Lechuga');
    const dialog = await openDialog(user);
    await chooseTarget(user, dialog);
    mockedGetLocationLayout.mockResolvedValue({
      layout: layoutOf({
        seedbed: [onion],
        target: [pepper, omitKeys({ ...lettuce }, ['position'])]
      }),
      etag: '"2"'
    });

    await user.click(
      within(dialog).getByRole('button', { name: 'Dejar sin colocar' })
    );

    expect(mockedTransplant.mock.calls[0][0].items).toEqual([
      { id: LETTUCE_ID, version: 3, bedId: TARGET_ID }
    ]);
    await user.click(await screen.findByRole('tab', { name: 'Sin sitio 1' }));
    const unplaced = screen.getByRole('region', {
      name: 'Cultivos sin sitio'
    });
    expect(
      within(
        within(unplaced).getByRole('group', { name: 'Bancal grande' })
      ).getByText('Lechuga')
    ).toBeInTheDocument();
    expect(
      invalidate.mock.calls.map(([filters]) => filters?.queryKey)
    ).toContainEqual(
      cultivationLogKeys.lists('00000000-0000-4000-8000-000000000001')
    );
  });

  it('does not offer a bed of the unplaced tray', async () => {
    const { user } = await openSelection();
    await select(user, 'Lechuga');

    const dialog = await openDialog(user);

    expect(
      within(dialog).queryByRole('radio', { name: /Bandeja/ })
    ).not.toBeInTheDocument();
  });
});

describe('LocationLayoutPage - locked draft while placing a transplant', () => {
  it('ignores the editing shortcuts while placing', async () => {
    const { user } = await openSelection();
    await select(user, 'Lechuga');
    await startPlacing(user);

    await user.keyboard('{Delete}');
    await user.keyboard('{Control>}d{/Control}');
    await user.keyboard('{Control>}s{/Control}');
    await user.keyboard('2');

    expect(
      screen.getByRole('button', { name: /^Lechuga/ })
    ).toBeInTheDocument();
    expect(placementBar()).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /^Guardar cambios \(/ })
    ).not.toBeInTheDocument();
  });

  it('does not delete the selection with the dialog open', async () => {
    const { user } = await openSelection();
    await select(user, 'Lechuga');
    await openDialog(user);

    await user.keyboard('{Delete}');

    expect(
      screen.getByRole('button', { name: /^Lechuga/ })
    ).toBeInTheDocument();
  });
});

describe('LocationLayoutPage - focus during a transplant', () => {
  it('moves the focus to the placement bar', async () => {
    const { user } = await openSelection();
    await select(user, 'Lechuga');

    await startPlacing(user);

    expect(placementBar()).toHaveFocus();
  });

  it('returns the focus to the transplant button on cancel', async () => {
    const { user } = await openSelection();
    await select(user, 'Lechuga');
    await startPlacing(user);

    await user.click(
      within(placementBar()).getByRole('button', { name: 'Cancelar' })
    );

    await waitFor(() => expect(transplantButton()).toHaveFocus());
  });

  it('moves the focus to the selection bar after a success', async () => {
    mockedTransplant.mockResolvedValue([]);
    const { user } = await openSelection();
    await select(user, 'Lechuga');
    await startPlacing(user);
    tapCanvasAt(220, 20);

    await user.click(confirmInBar());

    await waitFor(() =>
      expect(screen.getByRole('toolbar', { name: /acciones/i })).toHaveFocus()
    );
  });
});
