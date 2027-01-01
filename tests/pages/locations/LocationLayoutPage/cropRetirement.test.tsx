import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import LocationLayoutPage from '../../../../src/pages/locations/LocationLayoutPage/LocationLayoutPage';
import { getLocationLayout } from '../../../../src/services/locations.service';
import { batchRemovePlantInstances } from '../../../../src/services/plantInstances.service';
import { getPlantsByIds } from '../../../../src/services/plants.service';
import { ApiError } from '../../../../src/shared/errors/ApiError';
import { PreconditionFailedError } from '../../../../src/shared/errors/PreconditionFailedError';
import type { LayoutCrop } from '../../../../src/types/Location/LocationLayout';
import { CROP_END_REASONS } from '../../../../src/types/PlantInstance/PlantInstance';
import { validateSchema } from '../../../contract/openApiContract';
import { VALID_TEST_TOKEN } from '../../../fixtures/auth/authFixtures';
import {
  buildLayoutCrop,
  buildLocationLayout,
  buildPlacedBed
} from '../../../fixtures/locations/buildLocationLayout';
import { MODE_NAMES } from '../../../fixtures/layoutModeNames';
import {
  restorePointerCapture,
  stubPointerCapture
} from '../../../test-utils/pointerCapture';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { isInactive } from '../../../test-utils/layoutInteractionPage';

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
    batchUpdatePlantInstances: vi.fn().mockResolvedValue({ data: [] })
  })
);

vi.mock('../../../../src/services/plantRelations.service', () => ({
  getPlantRelationsForPlants: vi.fn().mockResolvedValue([])
}));

const mockedGetLocationLayout = vi.mocked(getLocationLayout);
const mockedGetPlantsByIds = vi.mocked(getPlantsByIds);
const mockedBatchRemove = vi.mocked(batchRemovePlantInstances);

const PATH = '/locations/:id/layout';
const ROUTE = '/locations/loc-1/layout';
const TODAY = '2026-12-06';
const TOMATO_ID = '44444444-4444-4444-8444-444444444441';
const BASIL_ID = '44444444-4444-4444-8444-444444444442';
const RETIRE = 'Retirar del bancal (fin de ciclo)';

const tomato = buildLayoutCrop({
  id: TOMATO_ID,
  plantId: 'plant-1',
  position: { x: 30, y: 30 },
  growthStatus: 'growing',
  version: 3,
  enteredAt: '2026-03-01'
});
const basil = buildLayoutCrop({
  id: BASIL_ID,
  plantId: 'plant-2',
  position: { x: 30, y: 90 },
  growthStatus: 'growing',
  version: 5,
  enteredAt: '2026-04-15'
});

function serveLayout(crops: readonly LayoutCrop[], etag = '"1"'): void {
  mockedGetLocationLayout.mockResolvedValue({
    layout: buildLocationLayout({ placedBeds: [buildPlacedBed({ crops })] }),
    etag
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
            identity: {
              name: { primary: id === 'plant-1' ? 'Tomate' : 'Albahaca' }
            },
            traits: { spacingCm: { min: 20 } }
          }
        ])
      ) as Awaited<ReturnType<typeof getPlantsByIds>>
    )
  );
}

async function openSelection(crops: readonly LayoutCrop[]) {
  const user = userEvent.setup();
  serveLayout(crops);
  renderWithProviders(<LocationLayoutPage />, {
    path: PATH,
    route: ROUTE,
    initialToken: VALID_TEST_TOKEN
  });
  await user.click(
    await screen.findByRole('radio', { name: MODE_NAMES.plants })
  );
  await user.click(
    screen.getByRole('button', { name: /^Seleccionar y mover/ })
  );
  return user;
}

function tomatoNode(): HTMLElement {
  return screen.getByRole('button', { name: /^Tomate/ });
}

function basilNode(): HTMLElement {
  return screen.getByRole('button', { name: /^Albahaca/ });
}

type User = ReturnType<typeof userEvent.setup>;

async function selectBoth(user: User): Promise<void> {
  await user.click(await screen.findByRole('button', { name: /^Tomate/ }));
  await user.keyboard('{Shift>}');
  await user.click(basilNode());
  await user.keyboard('{/Shift}');
}

async function retireAs(
  user: User,
  reasonName: string,
  endedAt?: string
): Promise<void> {
  await user.click(screen.getByRole('button', { name: RETIRE }));
  const dialog = screen.getByRole('dialog');
  await user.click(within(dialog).getByRole('radio', { name: reasonName }));
  if (endedAt) {
    const input = within(dialog).getByLabelText('Día de fin');
    await user.clear(input);
    await user.type(input, endedAt);
  }
  await user.click(
    within(dialog).getByRole('button', { name: 'Retirar del bancal' })
  );
}

function saveButton(count: number): HTMLElement {
  return screen.getByRole('button', { name: `Guardar cambios (${count})` });
}

function sentRemovalItems(): readonly unknown[] {
  return mockedBatchRemove.mock.calls.flatMap(([body]) => body.items);
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 6, 10, 0));
  servePlants();
  stubPointerCapture();
});

afterEach(() => {
  restorePointerCapture();
  vi.useRealTimers();
});

describe('LocationLayoutPage - retiring crops at the end of their cycle', () => {
  it('retires a harvested crop and saves it with its reason and end day', async () => {
    const user = await openSelection([tomato, basil]);
    await user.click(await screen.findByRole('button', { name: /^Tomate/ }));

    await retireAs(user, 'Cosechado (cultivo terminado)');

    expect(
      screen.queryByRole('button', { name: /^Tomate/ })
    ).not.toBeInTheDocument();
    expect(saveButton(1)).toBeInTheDocument();

    serveLayout([basil], '"2"');
    await user.click(saveButton(1));

    await waitFor(() => expect(mockedBatchRemove).toHaveBeenCalledTimes(1));
    const body = mockedBatchRemove.mock.calls[0][0];
    expect(body).toEqual({
      items: [
        { id: TOMATO_ID, version: 3, reason: 'harvested', endedAt: TODAY }
      ]
    });
    expect(validateSchema('BatchRemovePlantInstancesRequest', body)).toEqual(
      []
    );
    await waitFor(() =>
      expect(
        isInactive(screen.getByRole('button', { name: 'Guardar cambios' }))
      ).toBe(true)
    );
    expect(
      screen.queryByRole('button', { name: /^Tomate/ })
    ).not.toBeInTheDocument();
  });

  it('retires only the crops that entered their bed and keeps the others selected', async () => {
    const plannedBasil = { ...basil, enteredAt: '2026-12-20' };
    const user = await openSelection([tomato, plannedBasil]);
    await selectBoth(user);

    await user.click(screen.getByRole('button', { name: RETIRE }));
    expect(
      within(screen.getByRole('dialog')).getByText(
        /1 cultivo no se retira porque entra en el bancal después de hoy/
      )
    ).toBeInTheDocument();
    await user.click(screen.getByRole('radio', { name: 'Muerto' }));
    await user.click(
      screen.getByRole('button', { name: 'Retirar del bancal' })
    );

    expect(
      screen.queryByRole('button', { name: /^Tomate/ })
    ).not.toBeInTheDocument();
    expect(basilNode()).toBeInTheDocument();
    expect(
      screen.getByRole('combobox', { name: 'Estado de Albahaca' })
    ).toBeInTheDocument();
    expect(saveButton(1)).toBeInTheDocument();
  });

  it('does not offer retiring crops that entered after today', async () => {
    const user = await openSelection([{ ...tomato, enteredAt: '2026-12-20' }]);

    await user.click(await screen.findByRole('button', { name: /^Tomate/ }));

    expect(
      screen.queryByRole('button', { name: RETIRE })
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Eliminar seleccionadas' })
    ).toBeInTheDocument();
  });

  it('sends a past end day chosen in the dialog', async () => {
    const user = await openSelection([tomato]);
    await user.click(await screen.findByRole('button', { name: /^Tomate/ }));

    await retireAs(user, 'Muerto', '2026-11-20');
    await user.click(saveButton(1));

    await waitFor(() =>
      expect(sentRemovalItems()).toEqual([
        { id: TOMATO_ID, version: 3, reason: 'dead', endedAt: '2026-11-20' }
      ])
    );
  });

  it('records four radishes pulled out yesterday as one thinning', async () => {
    const radishes = [30, 60, 90, 120].map((y, index) =>
      buildLayoutCrop({
        id: `44444444-4444-4444-8444-44444444445${index}`,
        plantId: 'plant-1',
        position: { x: 30, y },
        growthStatus: 'growing',
        version: index + 1,
        enteredAt: '2026-11-01'
      })
    );
    const user = await openSelection(radishes);
    await screen.findAllByRole('button', { name: /^Tomate/ });
    await user.keyboard('{Shift>}');
    for (const node of screen.getAllByRole('button', { name: /^Tomate/ })) {
      await user.click(node);
    }
    await user.keyboard('{/Shift}');

    await retireAs(user, 'Sobraba (aclareo)', '2026-12-05');
    await user.click(saveButton(4));

    await waitFor(() => expect(mockedBatchRemove).toHaveBeenCalledTimes(1));
    const [[body]] = mockedBatchRemove.mock.calls;
    expect(body.items).toEqual(
      radishes.map(({ id, version }) => ({
        id,
        version,
        reason: CROP_END_REASONS.thinned,
        endedAt: '2026-12-05'
      }))
    );
    expect(validateSchema('BatchRemovePlantInstancesRequest', body)).toEqual(
      []
    );
  });

  it('undoes, redoes and discards a retirement before saving', async () => {
    const user = await openSelection([tomato, basil]);
    await user.click(await screen.findByRole('button', { name: /^Tomate/ }));
    await retireAs(user, 'Cosechado (cultivo terminado)');

    await user.click(screen.getByRole('button', { name: 'Deshacer' }));
    expect(tomatoNode()).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Guardar cambios' })
    ).toBeDisabled();

    await user.click(screen.getByRole('button', { name: 'Rehacer' }));
    expect(
      screen.queryByRole('button', { name: /^Tomate/ })
    ).not.toBeInTheDocument();
    expect(saveButton(1)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Descartar cambios' }));
    await user.click(
      within(
        screen.getByRole('alertdialog', { name: '¿Descartar cambios?' })
      ).getByRole('button', { name: 'Descartar' })
    );
    expect(tomatoNode()).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Guardar cambios' })
    ).toBeDisabled();
    expect(mockedBatchRemove).not.toHaveBeenCalled();
  });

  it('cannot undo a retirement once it is saved', async () => {
    const user = await openSelection([tomato, basil]);
    await user.click(await screen.findByRole('button', { name: /^Tomate/ }));
    await retireAs(user, 'Cosechado (cultivo terminado)');
    serveLayout([basil], '"2"');

    await user.click(saveButton(1));

    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Deshacer' })).toBeDisabled()
    );
  });

  it('deletes crops placed by mistake with Supr without a dialog and no end day', async () => {
    const user = await openSelection([tomato, basil]);
    await user.click(await screen.findByRole('button', { name: /^Tomate/ }));

    await user.keyboard('{Delete}');

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /^Tomate/ })
    ).not.toBeInTheDocument();
    await user.click(saveButton(1));
    await waitFor(() =>
      expect(sentRemovalItems()).toEqual([
        { id: TOMATO_ID, version: 3, reason: 'mistake' }
      ])
    );
  });

  it('sends a retirement and a deletion of the same bed in one batch', async () => {
    const user = await openSelection([tomato, basil]);
    await user.click(await screen.findByRole('button', { name: /^Tomate/ }));
    await retireAs(user, 'Cosechado (cultivo terminado)');
    await user.click(basilNode());
    await user.click(
      screen.getByRole('button', { name: 'Eliminar seleccionadas' })
    );

    await user.click(saveButton(2));

    await waitFor(() => expect(mockedBatchRemove).toHaveBeenCalledTimes(1));
    expect(sentRemovalItems()).toEqual([
      { id: TOMATO_ID, version: 3, reason: 'harvested', endedAt: TODAY },
      { id: BASIL_ID, version: 5, reason: 'mistake' }
    ]);
  });

  async function notifications(): Promise<HTMLElement> {
    return screen.findByRole('region', { name: 'Notificaciones del sistema' });
  }

  it('announces a concurrent change, reloads and keeps the retirement pending', async () => {
    const user = await openSelection([tomato, basil]);
    await user.click(await screen.findByRole('button', { name: /^Tomate/ }));
    await retireAs(user, 'Cosechado (cultivo terminado)');
    mockedBatchRemove.mockRejectedValueOnce(new PreconditionFailedError());
    serveLayout([{ ...tomato, version: 4 }, basil], '"2"');

    await user.click(saveButton(1));

    const toasts = await notifications();
    await waitFor(() =>
      expect(toasts).toHaveTextContent(/Algún cultivo cambió en otro sitio/)
    );
    expect(toasts.textContent).not.toMatch(/\b4\d\d\b/);
    await waitFor(() =>
      expect(mockedGetLocationLayout.mock.calls.length).toBeGreaterThan(1)
    );
    expect(saveButton(1)).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /^Tomate/ })
    ).not.toBeInTheDocument();
  });

  it.each([
    ['end day', { 'items.0.endedAt': 'Must not be before the crop entered' }],
    [
      'reason',
      {
        'items.0.reason':
          'Must be one of harvested, dead, mistake, not_germinated, thinned'
      }
    ]
  ])(
    'shows the generic save error when the server rejects the %s',
    async (_label, errors) => {
      const user = await openSelection([tomato, basil]);
      await user.click(await screen.findByRole('button', { name: /^Tomate/ }));
      await retireAs(user, 'Muerto');
      mockedBatchRemove.mockRejectedValueOnce(
        new ApiError('Validation failed', 400, errors)
      );

      await user.click(saveButton(1));

      const toasts = await notifications();
      await waitFor(() =>
        expect(toasts).toHaveTextContent(
          'No se ha podido guardar la distribución.'
        )
      );
      expect(saveButton(1)).toBeInTheDocument();
    }
  );

  it('warns before leaving planting mode with a pending retirement', async () => {
    const user = await openSelection([tomato, basil]);
    await user.click(await screen.findByRole('button', { name: /^Tomate/ }));
    await retireAs(user, 'Cosechado (cultivo terminado)');

    await user.click(screen.getByRole('radio', { name: MODE_NAMES.read }));

    expect(
      screen.getByRole('alertdialog', { name: '¿Descartar cambios?' })
    ).toBeInTheDocument();
  });
});
