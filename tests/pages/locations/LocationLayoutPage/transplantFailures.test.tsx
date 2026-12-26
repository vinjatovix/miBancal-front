import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import LocationLayoutPage from '../../../../src/pages/locations/LocationLayoutPage/LocationLayoutPage';
import { getLocationLayout } from '../../../../src/services/locations.service';
import {
  getBedForEdit,
  getBedList
} from '../../../../src/services/beds.service';
import { transplantPlantInstances } from '../../../../src/services/plantInstances.service';
import { getPlantsByIds } from '../../../../src/services/plants.service';
import { ApiError } from '../../../../src/shared/errors/ApiError';
import { PreconditionFailedError } from '../../../../src/shared/errors/PreconditionFailedError';
import type { Bed, BedType } from '../../../../src/types/Bed/Bed';
import type { PlacedBedSummary } from '../../../../src/types/Location/LocationLayout';
import { VALID_TEST_TOKEN } from '../../../fixtures/auth/authFixtures';
import { buildBed } from '../../../fixtures/beds/buildBed';
import {
  buildLayoutCrop,
  buildLocationLayout,
  buildPlacedBed
} from '../../../fixtures/locations/buildLocationLayout';
import { buildPayloadTooLargeError } from '../../../fixtures/plantInstances/buildPayloadTooLargeError';
import { buildSpatialConflictError } from '../../../fixtures/plantInstances/buildSpatialConflictError';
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
const mockedTransplant = vi.mocked(transplantPlantInstances);
const originalDOMPoint = globalThis.DOMPoint;

const SEEDBED_ID = '22222222-2222-4222-8222-222222222221';
const TARGET_ID = '22222222-2222-4222-8222-222222222222';
const LETTUCE_ID = '44444444-4444-4444-8444-444444444441';
const PEPPER_ID = '44444444-4444-4444-8444-444444444443';
const GENERIC = 'No se pudo hacer el trasplante. Inténtalo de nuevo.';

const lettuce = buildLayoutCrop({
  id: LETTUCE_ID,
  plantId: 'plant-1',
  position: { x: 20, y: 20 },
  version: 3,
  enteredAt: '2026-12-01'
});
const pepper = buildLayoutCrop({
  id: PEPPER_ID,
  plantId: 'plant-3',
  position: { x: 70, y: 70 },
  version: 1
});

function bed(
  id: string,
  name: string,
  x: number,
  bedType: PlacedBedSummary['bedType'],
  crops: PlacedBedSummary['crops']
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

const LAYOUT = buildLocationLayout({
  placedBeds: [
    bed(SEEDBED_ID, 'Semillero', 0, 'seedbed', [lettuce]),
    bed(TARGET_ID, 'Bancal grande', 200, 'raised_bed', [pepper])
  ],
  unplacedBeds: []
});

function apiBed(id: string, name: string, bedType: BedType, x: number): Bed {
  return buildBed({
    id,
    name,
    bedType,
    locationId: 'loc-1',
    location: { id: 'loc-1', name: 'Huerto de casa' },
    position: { x, y: 0 }
  });
}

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
  const names: Readonly<Record<string, string>> = {
    'plant-1': 'Lechuga',
    'plant-3': 'Pimiento'
  };
  mockedGetPlantsByIds.mockImplementation((ids) =>
    Promise.resolve(
      new Map(
        ids.map((id) => [
          id,
          {
            id,
            identity: { name: { primary: names[id] } },
            traits: { spacingCm: { min: 20 } }
          }
        ])
      ) as Awaited<ReturnType<typeof getPlantsByIds>>
    )
  );
}

function conflictError(errors?: Record<string, string>): ApiError {
  const payload = buildSpatialConflictError(errors);
  return new ApiError(payload.message, 409, payload.errors);
}

type User = ReturnType<typeof userEvent.setup>;

async function openDialog(): Promise<{ user: User; dialog: HTMLElement }> {
  renderWithProviders(<LocationLayoutPage />, {
    path: '/locations/:id/layout',
    route: '/locations/loc-1/layout',
    initialToken: VALID_TEST_TOKEN
  });
  const user = userEvent.setup();
  await user.click(await screen.findByRole('radio', { name: 'Sembrar' }));
  await user.click(
    screen.getByRole('button', { name: /^Seleccionar y mover/ })
  );
  await user.click(await screen.findByRole('button', { name: /^Lechuga/ }));
  await user.click(screen.getByRole('button', { name: 'Trasplantar' }));
  const dialog = await screen.findByRole('dialog');
  await user.click(
    await within(dialog).findByRole('radio', {
      name: 'Bancal grande · Elevado'
    })
  );
  return { user, dialog };
}

async function rejectWithoutPlacing(error: unknown): Promise<HTMLElement> {
  mockedTransplant.mockRejectedValue(error);
  const { user, dialog } = await openDialog();
  await user.click(
    within(dialog).getByRole('radio', { name: 'Trasplantar sin colocar' })
  );
  await user.click(
    within(dialog).getByRole('button', { name: 'Confirmar trasplante' })
  );
  await waitFor(() => expect(mockedTransplant).toHaveBeenCalledTimes(1));
  return dialog;
}

function canvas(): Element {
  return screen.getByRole('graphics-document', { name: /Plano a escala/ });
}

async function rejectWhilePlacing(error: unknown): Promise<void> {
  mockedTransplant.mockRejectedValue(error);
  const { user, dialog } = await openDialog();
  await user.click(
    within(dialog).getByRole('button', { name: 'Colocar en el plano' })
  );
  const pointer = { pointerId: 1, pointerType: 'mouse', clientX: 220 };
  fireEvent.pointerDown(canvas(), { ...pointer, clientY: 20 });
  fireEvent.pointerUp(canvas(), { ...pointer, clientY: 20 });
  await user.click(
    within(
      screen.getByRole('toolbar', {
        name: 'Colocar el trasplante en Bancal grande'
      })
    ).getByRole('button', { name: 'Confirmar trasplante' })
  );
  await waitFor(() => expect(mockedTransplant).toHaveBeenCalledTimes(1));
}

function failureMarks(): NodeListOf<Element> {
  return canvas().querySelectorAll('.transplant-placement-layer__failure');
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedGetBedForEdit.mockImplementation(async (id) => ({
    bed: buildBed({ id }),
    etag: '"bed"'
  }));
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 21, 10, 0));
  servePlants();
  mockedGetLocationLayout.mockResolvedValue({ layout: LAYOUT, etag: '"1"' });
  mockedGetBedList.mockResolvedValue([
    apiBed(SEEDBED_ID, 'Semillero', 'seedbed', 0),
    apiBed(TARGET_ID, 'Bancal grande', 'raised_bed', 200)
  ]);
  stubPointerCapture();
  stubIdentityCanvasGeometry();
});

afterEach(() => {
  restorePointerCapture();
  globalThis.DOMPoint = originalDOMPoint;
  Reflect.deleteProperty(SVGElement.prototype, 'getScreenCTM');
  vi.useRealTimers();
});

describe('LocationLayoutPage - why a transplant is rejected', () => {
  it.each([
    [
      'a 409 bounds',
      conflictError({ conflictType: 'bounds', itemIndex: '0' }),
      'Un cultivo queda fuera del bancal de destino.'
    ],
    [
      'a 409 existing',
      conflictError({ conflictType: 'existing', itemIndex: '0' }),
      'Un cultivo choca con otro cultivo del bancal de destino.'
    ],
    [
      'a 409 internal',
      conflictError({ conflictType: 'internal', itemIndex: '0' }),
      'Dos cultivos del trasplante chocan entre sí.'
    ],
    [
      'a 409 concurrentModification',
      conflictError({ conflictType: 'concurrentModification' }),
      'Un bancal cambió en otro sitio. Revisa el plano.'
    ],
    [
      'a 409 without conflictType',
      conflictError(),
      'Un cultivo ya está cosechado o muerto. Quítalo de la selección.'
    ],
    [
      'a 412',
      new PreconditionFailedError(),
      'Un cultivo cambió en otro sitio. Revisa la selección.'
    ],
    [
      'a 404',
      new ApiError('Not found', 404),
      'Un cultivo o el bancal de destino ya no existe. Elige otro destino.'
    ],
    [
      'a 413',
      new ApiError(
        buildPayloadTooLargeError().message,
        413,
        buildPayloadTooLargeError().errors
      ),
      'Solo puedes trasplantar 1000 cultivos de una vez.'
    ],
    [
      'another 400',
      new ApiError('Validation failed', 400, { 'items.0.version': 'Bad' }),
      'El servidor rechazó estos campos: items.0.version'
    ]
  ])('explains %s with its own message', async (_label, error, message) => {
    await rejectWithoutPlacing(error);

    expect((await screen.findAllByText(message)).length).toBeGreaterThan(0);
    expect(screen.queryAllByText(GENERIC)).toHaveLength(0);
  });

  it.each([
    ['a network error', new TypeError('Failed to fetch')],
    ['a 500', new ApiError('Server error', 500)]
  ])('explains %s with the generic message', async (_label, error) => {
    await rejectWithoutPlacing(error);

    expect((await screen.findAllByText(GENERIC)).length).toBeGreaterThan(0);
  });

  it.each([
    [
      'a 409 concurrentModification',
      conflictError({ conflictType: 'concurrentModification' })
    ],
    ['a 412', new PreconditionFailedError()]
  ])('reloads the plan after %s', async (_label, error) => {
    await rejectWithoutPlacing(error);

    await waitFor(() =>
      expect(mockedGetLocationLayout.mock.calls.length).toBeGreaterThan(1)
    );
  });

  it('shows the error of the day next to its field', async () => {
    const dialog = await rejectWithoutPlacing(
      new ApiError('Validation failed', 400, { transplantedAt: 'Invalid' })
    );

    expect(
      await within(dialog).findByText(
        'El servidor no acepta este día. Elige otro día.'
      )
    ).toBeInTheDocument();
  });

  it('shows the rejection inside the dialog as an alert', async () => {
    const dialog = await rejectWithoutPlacing(
      conflictError({ conflictType: 'bounds', itemIndex: '0' })
    );

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'Un cultivo queda fuera del bancal de destino.'
    );
  });

  it('keeps every crop in its bed after a rejection', async () => {
    await rejectWithoutPlacing(new ApiError('Server error', 500));

    await screen.findAllByText(GENERIC);
    expect(
      screen.getByRole('button', { name: /^Lechuga/ })
    ).toBeInTheDocument();
    expect(mockedTransplant).toHaveBeenCalledTimes(1);
  });
});

describe('LocationLayoutPage - a crop that is no longer living', () => {
  it('marks the crop in its source bed after the reload', async () => {
    mockedTransplant.mockRejectedValue(conflictError({ cropId: LETTUCE_ID }));
    const { user, dialog } = await openDialog();
    await user.click(
      within(dialog).getByRole('radio', { name: 'Trasplantar sin colocar' })
    );
    mockedGetLocationLayout.mockResolvedValue({
      layout: buildLocationLayout({
        placedBeds: [
          bed(SEEDBED_ID, 'Semillero', 0, 'seedbed', [
            { ...lettuce, growthStatus: 'dead', version: 4 }
          ]),
          bed(TARGET_ID, 'Bancal grande', 200, 'raised_bed', [pepper])
        ],
        unplacedBeds: []
      }),
      etag: '"2"'
    });

    await user.click(
      within(dialog).getByRole('button', { name: 'Confirmar trasplante' })
    );

    expect(
      await screen.findByRole('button', { name: /^Lechuga.*impide guardar/ })
    ).toBeInTheDocument();
  });
});

describe('LocationLayoutPage - rejected while placing', () => {
  it('marks the crop at its planned position', async () => {
    await rejectWhilePlacing(
      conflictError({ conflictType: 'bounds', itemIndex: '0' })
    );

    await waitFor(() => expect(failureMarks()).toHaveLength(1));
    expect(
      within(
        screen.getByRole('toolbar', {
          name: 'Colocar el trasplante en Bancal grande'
        })
      ).getByRole('alert')
    ).toHaveTextContent('Un cultivo queda fuera del bancal de destino.');
  });

  it('marks also the destination crop it collides with', async () => {
    await rejectWhilePlacing(
      conflictError({
        conflictType: 'existing',
        itemIndex: '0',
        collidingWithCropId: PEPPER_ID
      })
    );

    await waitFor(() => expect(failureMarks()).toHaveLength(2));
  });
});
