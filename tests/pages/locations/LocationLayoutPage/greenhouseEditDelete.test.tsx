import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import LocationLayoutPage from '../../../../src/pages/locations/LocationLayoutPage/LocationLayoutPage';
import { openSelectionSheet } from '../../../test-utils/layoutInteractionPage';
import {
  deleteGreenhouse,
  updateGreenhouse
} from '../../../../src/services/greenhouses.service';
import { getLocationLayout } from '../../../../src/services/locations.service';
import { ApiError } from '../../../../src/shared/errors/ApiError';
import { NetworkError } from '../../../../src/shared/errors/NetworkError';
import { PreconditionFailedError } from '../../../../src/shared/errors/PreconditionFailedError';
import type { Greenhouse } from '../../../../src/types/Greenhouse/Greenhouse';
import type { LocationLayoutResponse } from '../../../../src/types/Location/LocationLayout';
import {
  buildGreenhouse,
  buildGreenhouseSummary
} from '../../../fixtures/locations/buildGreenhouse';
import {
  buildLocationLayout,
  buildLocationLayoutSummary,
  buildPlacedBed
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
  updateLocation: vi.fn(),
  updateLocationLayout: vi.fn()
}));

vi.mock('../../../../src/services/greenhouses.service', () => ({
  createGreenhouse: vi.fn(),
  updateGreenhouse: vi.fn(),
  deleteGreenhouse: vi.fn(),
  greenhouseEntityTag: (version: number) => `"${version}"`
}));

vi.mock('../../../../src/services/beds.service', () => ({
  createBed: vi.fn(),
  deleteBed: vi.fn(),
  getBedForEdit: vi.fn(),
  getBedList: vi.fn(),
  updateBed: vi.fn()
}));

vi.mock('../../../../src/services/plants.service', () => ({
  getPlantsByIds: vi.fn().mockResolvedValue(new Map()),
  getPlantList: vi.fn().mockResolvedValue({
    data: [],
    pagination: { page: 1, limit: 50, totalPages: 1, totalItems: 0 }
  })
}));

vi.mock('../../../../src/services/plantRelations.service', () => ({
  getPlantRelationsForPlants: vi.fn().mockResolvedValue([])
}));

const mockedGetLocationLayout = vi.mocked(getLocationLayout);
const mockedUpdateGreenhouse = vi.mocked(updateGreenhouse);
const mockedDeleteGreenhouse = vi.mocked(deleteGreenhouse);

const PATH = '/locations/:id/layout';
const ROUTE = '/locations/loc-1/layout';
const NORTE_ID = '66666666-6666-4666-8666-666666666661';
const SUR_ID = '66666666-6666-4666-8666-666666666662';
const BED_IDS = [
  '55555555-5555-4555-8555-555555555551',
  '55555555-5555-4555-8555-555555555552'
] as const;
const CONCURRENT_WARNING =
  'La disposición cambió en otro sitio. Hemos recargado los datos; revísalos antes de guardar.';
const GONE_WARNING = 'El invernadero ya no existe. Hemos recargado el plano.';
const DIRTY_REASON =
  'Guarda o descarta los cambios del plano antes de editar o borrar un invernadero.';

function inside(id: string, name: string, x: number) {
  return buildPlacedBed({
    id,
    name,
    width: 100,
    height: 50,
    position: { x, y: 30 },
    rotation: 0,
    environment: 'greenhouse'
  });
}

function buildLayout(
  overrides: Partial<LocationLayoutResponse> = {}
): LocationLayoutResponse {
  return buildLocationLayout({
    location: buildLocationLayoutSummary({ width: 3000, height: 2000 }),
    placedBeds: [
      inside(BED_IDS[0], 'Tomates', 30),
      inside(BED_IDS[1], 'Lechugas', 210)
    ],
    unplacedBeds: [],
    greenhouses: [
      buildGreenhouseSummary({
        id: NORTE_ID,
        name: 'Norte',
        position: { x: 0, y: 0 },
        version: 3
      })
    ],
    ...overrides
  });
}

function serve(...layouts: LocationLayoutResponse[]) {
  let index = 0;
  mockedGetLocationLayout.mockImplementation(() => {
    const layout = layouts[Math.min(index, layouts.length - 1)]!;
    index += 1;
    return Promise.resolve({ layout, etag: `"${index}"` });
  });
}

async function openPositionMode() {
  const user = userEvent.setup();
  const view = renderWithProviders(<LocationLayoutPage />, {
    path: PATH,
    route: ROUTE
  });
  await user.click(
    await screen.findByRole('radio', { name: MODE_NAMES.position })
  );
  return { user, ...view };
}

async function openEditPanel(user: ReturnType<typeof userEvent.setup>) {
  const menu = await openActions(user);
  await user.click(within(menu).getByRole('menuitem', { name: 'Editar' }));
  return screen.findByRole('dialog', { name: 'Editar invernadero' });
}

async function confirmDeletion(user: ReturnType<typeof userEvent.setup>) {
  const menu = await openActions(user);
  await user.click(within(menu).getByRole('menuitem', { name: 'Borrar' }));
  const confirm = await screen.findByRole('alertdialog');
  await user.click(within(confirm).getByRole('button', { name: 'Borrar' }));
  return confirm;
}

async function openActions(
  user: ReturnType<typeof userEvent.setup>,
  name = 'Norte'
) {
  await user.click(
    screen.getByRole('button', { name: `Invernadero ${name}, 600 × 300 cm` })
  );
  await user.click(
    await screen.findByRole('button', { name: `Acciones de ${name}` })
  );
  return screen.getByRole('menu');
}

function unplacedSur() {
  return buildGreenhouseSummary({
    id: SUR_ID,
    name: 'Sur',
    position: null,
    version: 2
  });
}

function withUnplacedSur(): LocationLayoutResponse {
  return buildLayout({
    greenhouses: [...buildLayout().greenhouses, unplacedSur()]
  });
}

async function changeWidth(
  user: ReturnType<typeof userEvent.setup>,
  panel: HTMLElement,
  value: string
) {
  const width = within(panel).getByLabelText('Ancho (cm)');
  await user.clear(width);
  await user.type(width, value);
  await user.click(within(panel).getByRole('button', { name: 'Guardar' }));
}

function emulateCoarsePointer(): void {
  window.matchMedia = vi.fn((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn()
  }));
}

const desktopMatchMedia = window.matchMedia;

beforeEach(() => {
  vi.clearAllMocks();
  stubPointerCapture();
});

afterEach(() => {
  window.matchMedia = desktopMatchMedia;
  restorePointerCapture();
});

describe('editing and deleting a greenhouse from the location layout', () => {
  it('renames the greenhouse and shows the new name after reloading', async () => {
    const renamed = buildLayout({
      greenhouses: [
        buildGreenhouseSummary({
          id: NORTE_ID,
          name: 'Norte grande',
          position: { x: 0, y: 0 },
          version: 4
        })
      ]
    });
    serve(buildLayout(), renamed);
    mockedUpdateGreenhouse.mockResolvedValueOnce(
      buildGreenhouse({ id: NORTE_ID, name: 'Norte grande' })
    );
    const { user } = await openPositionMode();

    const menu = await openActions(user);
    await user.click(within(menu).getByRole('menuitem', { name: 'Editar' }));
    const panel = await screen.findByRole('dialog', {
      name: 'Editar invernadero'
    });
    const name = within(panel).getByLabelText('Nombre');
    await user.clear(name);
    await user.type(name, 'Norte grande');
    await user.click(within(panel).getByRole('button', { name: 'Guardar' }));

    expect(
      await screen.findByRole('button', {
        name: 'Invernadero Norte grande, 600 × 300 cm'
      })
    ).toBeInTheDocument();
    expect(mockedUpdateGreenhouse).toHaveBeenCalledExactlyOnceWith(
      'loc-1',
      NORTE_ID,
      { name: 'Norte grande' },
      '"3"'
    );
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Editar invernadero' })
      ).not.toBeInTheDocument()
    );
  });

  it('blocks a resize that would cut a bed without sending anything', async () => {
    serve(buildLayout());
    const { user } = await openPositionMode();

    const menu = await openActions(user);
    await user.click(within(menu).getByRole('menuitem', { name: 'Editar' }));
    const panel = await screen.findByRole('dialog', {
      name: 'Editar invernadero'
    });
    const width = within(panel).getByLabelText('Ancho (cm)');
    await user.clear(width);
    await user.type(width, '250');
    await user.click(within(panel).getByRole('button', { name: 'Guardar' }));

    expect(within(panel).getByRole('alert')).toHaveTextContent(
      'El bancal «Lechugas» cruzaría la pared del invernadero.'
    );
    expect(mockedUpdateGreenhouse).not.toHaveBeenCalled();
  });

  it('keeps the panel open with the rule the server rejected', async () => {
    serve(buildLayout());
    mockedUpdateGreenhouse.mockRejectedValueOnce(
      new ApiError('Conflict', 409, {
        conflictType: 'structureBoundary',
        bedId: BED_IDS[1]
      })
    );
    const { user } = await openPositionMode();

    const panel = await openEditPanel(user);
    const width = within(panel).getByLabelText('Ancho (cm)');
    await user.clear(width);
    await user.type(width, '700');
    await user.click(within(panel).getByRole('button', { name: 'Guardar' }));

    expect(await within(panel).findByRole('alert')).toHaveTextContent(
      'El bancal «Lechugas» cruzaría la pared del invernadero.'
    );
    expect(
      screen.getByRole('dialog', { name: 'Editar invernadero' })
    ).toBeInTheDocument();
    expect(mockedUpdateGreenhouse).toHaveBeenCalledTimes(1);
  });

  it('disables edit and delete with the reason while the layout has unsaved changes', async () => {
    serve(buildLayout());
    const { user } = await openPositionMode();
    const first = await openActions(user);
    await user.click(within(first).getByRole('menuitem', { name: /^Girar/ }));
    await user.click(screen.getByRole('button', { name: 'Acciones de Norte' }));
    const menu = screen.getByRole('menu');
    const edit = within(menu).getByRole('menuitem', { name: 'Editar' });
    const remove = within(menu).getByRole('menuitem', { name: 'Borrar' });

    expect(edit).toHaveAttribute('aria-disabled', 'true');
    expect(remove).toHaveAttribute('aria-disabled', 'true');
    expect(edit).toHaveAccessibleDescription(DIRTY_REASON);
    expect(remove).toHaveAccessibleDescription(DIRTY_REASON);
  });

  it('deletes the greenhouse after confirming and leaves its beds in place', async () => {
    const withoutGreenhouse = buildLayout({ greenhouses: [] });
    serve(buildLayout(), withoutGreenhouse);
    mockedDeleteGreenhouse.mockResolvedValueOnce(undefined);
    const { user } = await openPositionMode();

    const menu = await openActions(user);
    await user.click(within(menu).getByRole('menuitem', { name: 'Borrar' }));
    const confirm = await screen.findByRole('alertdialog');
    expect(confirm).toHaveTextContent(
      '¿Borrar el invernadero «Norte»? Sus 2 bancales se quedan donde están, con entorno «Invernadero».'
    );
    await user.click(within(confirm).getByRole('button', { name: 'Borrar' }));

    await waitFor(() =>
      expect(
        screen.queryByRole('button', {
          name: 'Invernadero Norte, 600 × 300 cm'
        })
      ).not.toBeInTheDocument()
    );
    expect(mockedDeleteGreenhouse).toHaveBeenCalledExactlyOnceWith(
      'loc-1',
      NORTE_ID,
      '"3"'
    );
    expect(
      screen.getByRole('button', { name: /^Bancal Tomates,/ })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /^Bancal Lechugas,/ })
    ).toBeInTheDocument();
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  });

  it('keeps the confirmation open and reports a failed deletion', async () => {
    serve(buildLayout());
    mockedDeleteGreenhouse.mockRejectedValueOnce(
      new NetworkError(new TypeError('offline'))
    );
    const { user } = await openPositionMode();

    const confirm = await confirmDeletion(user);

    expect(
      await screen.findByText(
        'No se ha podido conectar. Comprueba tu conexión e inténtalo de nuevo.'
      )
    ).toBeInTheDocument();
    expect(confirm).toBeInTheDocument();
    expect(
      within(confirm).getByRole('button', { name: 'Borrar' })
    ).toBeEnabled();
  });

  it('reloads and warns when the greenhouse no longer exists', async () => {
    serve(buildLayout(), buildLayout({ greenhouses: [] }));
    mockedDeleteGreenhouse.mockRejectedValueOnce(
      new ApiError('Not found', 404)
    );
    const { user } = await openPositionMode();

    const menu = await openActions(user);
    await user.click(within(menu).getByRole('menuitem', { name: 'Borrar' }));
    const confirm = await screen.findByRole('alertdialog');
    await user.click(within(confirm).getByRole('button', { name: 'Borrar' }));

    expect(
      await screen.findByText(
        'El invernadero ya no existe. Hemos recargado el plano.'
      )
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    );
  });

  it('deletes an unplaced greenhouse from its tray menu', async () => {
    const unplaced = buildGreenhouseSummary({
      id: SUR_ID,
      name: 'Sur',
      position: null,
      version: 2
    });
    const layout = buildLayout({
      greenhouses: [...buildLayout().greenhouses, unplaced]
    });
    serve(layout, buildLayout());
    mockedDeleteGreenhouse.mockResolvedValueOnce(undefined);
    const { user } = await openPositionMode();

    await user.click(
      await screen.findByRole('button', { name: 'Acciones de Sur' })
    );
    await user.click(screen.getByRole('menuitem', { name: 'Borrar' }));
    const confirm = await screen.findByRole('alertdialog');
    expect(confirm).toHaveTextContent('¿Borrar el invernadero «Sur»?');
    expect(confirm).not.toHaveTextContent('se quedan donde están');
    await user.click(within(confirm).getByRole('button', { name: 'Borrar' }));

    await waitFor(() =>
      expect(
        screen.queryByRole('button', { name: 'Colocar el invernadero Sur' })
      ).not.toBeInTheDocument()
    );
    expect(mockedDeleteGreenhouse).toHaveBeenCalledExactlyOnceWith(
      'loc-1',
      SUR_ID,
      '"2"'
    );
  });

  it('blocks a resize that would overlap another greenhouse without sending anything', async () => {
    serve(
      buildLayout({
        greenhouses: [
          ...buildLayout().greenhouses,
          buildGreenhouseSummary({
            id: SUR_ID,
            name: 'Sur',
            position: { x: 800, y: 0 },
            version: 2
          })
        ]
      })
    );
    const { user } = await openPositionMode();

    const panel = await openEditPanel(user);
    await changeWidth(user, panel, '900');

    expect(within(panel).getByRole('alert')).toHaveTextContent(
      'El invernadero se solaparía con el invernadero «Sur».'
    );
    expect(mockedUpdateGreenhouse).not.toHaveBeenCalled();
  });

  it.each([
    ['412', () => new PreconditionFailedError(), CONCURRENT_WARNING],
    ['404', () => new ApiError('Not found', 404), GONE_WARNING]
  ])(
    'closes the edit panel and reloads after a %s',
    async (_status, error, warning) => {
      serve(buildLayout());
      mockedUpdateGreenhouse.mockRejectedValueOnce(error());
      const { user } = await openPositionMode();

      const panel = await openEditPanel(user);
      await changeWidth(user, panel, '700');

      expect(await screen.findByText(warning)).toBeInTheDocument();
      await waitFor(() =>
        expect(
          screen.queryByRole('dialog', { name: 'Editar invernadero' })
        ).not.toBeInTheDocument()
      );
      expect(mockedUpdateGreenhouse).toHaveBeenCalledTimes(1);
      expect(mockedGetLocationLayout).toHaveBeenCalledTimes(2);
    }
  );

  it('marks the field the server rejected and keeps the panel open', async () => {
    serve(buildLayout());
    mockedUpdateGreenhouse.mockRejectedValueOnce(
      new ApiError('Bad request', 400, { width: 'must be positive' })
    );
    const { user } = await openPositionMode();

    const panel = await openEditPanel(user);
    await changeWidth(user, panel, '700');

    await waitFor(() =>
      expect(
        within(panel).getByLabelText('Ancho (cm)')
      ).toHaveAccessibleDescription('Escribe un ancho mayor que 0.')
    );
    expect(
      screen.getByRole('dialog', { name: 'Editar invernadero' })
    ).toBeInTheDocument();
  });

  it('keeps the edit panel open on Escape while the change is being sent', async () => {
    serve(buildLayout());
    const sent: { resolve?: (greenhouse: Greenhouse) => void } = {};
    mockedUpdateGreenhouse.mockReturnValueOnce(
      new Promise((resolve) => {
        sent.resolve = resolve;
      })
    );
    const { user } = await openPositionMode();

    const panel = await openEditPanel(user);
    await changeWidth(user, panel, '700');
    await user.keyboard('{Escape}');

    expect(
      screen.getByRole('dialog', { name: 'Editar invernadero' })
    ).toBeInTheDocument();
    sent.resolve?.(buildGreenhouse({ id: NORTE_ID, width: 700 }));
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Editar invernadero' })
      ).not.toBeInTheDocument()
    );
  });

  it('forgets the error of a failed edit when the panel opens again', async () => {
    serve(buildLayout());
    mockedUpdateGreenhouse.mockRejectedValueOnce(
      new ApiError('Conflict', 409, {
        conflictType: 'structureBoundary',
        bedId: BED_IDS[1]
      })
    );
    const { user } = await openPositionMode();

    const panel = await openEditPanel(user);
    await changeWidth(user, panel, '700');
    await within(panel).findByRole('alert');
    await user.click(within(panel).getByRole('button', { name: 'Cancelar' }));
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Editar invernadero' })
      ).not.toBeInTheDocument()
    );
    await user.click(screen.getByRole('button', { name: 'Acciones de Norte' }));
    await user.click(screen.getByRole('menuitem', { name: 'Editar' }));
    const reopened = await screen.findByRole('dialog', {
      name: 'Editar invernadero'
    });

    expect(within(reopened).queryByRole('alert')).not.toBeInTheDocument();
  });

  it('offers edit, place and delete in the tray and edits the unplaced greenhouse', async () => {
    serve(withUnplacedSur());
    const { user } = await openPositionMode();

    await user.click(
      await screen.findByRole('button', { name: 'Acciones de Sur' })
    );
    const items = within(screen.getByRole('menu')).getAllByRole('menuitem');
    expect(items.map((item) => item.textContent)).toEqual([
      'Editar',
      'Colocar',
      'Borrar'
    ]);
    await user.click(screen.getByRole('menuitem', { name: 'Editar' }));
    const panel = await screen.findByRole('dialog', {
      name: 'Editar invernadero'
    });

    expect(within(panel).getByLabelText('Nombre')).toHaveValue('Sur');
  });

  it('disables edit and delete in the tray while the layout has unsaved changes', async () => {
    serve(withUnplacedSur());
    const { user } = await openPositionMode();
    const first = await openActions(user);
    await user.click(within(first).getByRole('menuitem', { name: /^Girar/ }));

    await user.click(screen.getByRole('button', { name: 'Acciones de Sur' }));
    const menu = screen.getByRole('menu', { name: 'Acciones de Sur' });
    const edit = within(menu).getByRole('menuitem', { name: 'Editar' });
    const remove = within(menu).getByRole('menuitem', { name: 'Borrar' });

    expect(edit).toHaveAttribute('aria-disabled', 'true');
    expect(remove).toHaveAttribute('aria-disabled', 'true');
    expect(edit).toHaveAccessibleDescription(DIRTY_REASON);
    expect(remove).toHaveAccessibleDescription(DIRTY_REASON);
  });

  it('offers edit and delete in the bottom bar on a coarse pointer', async () => {
    emulateCoarsePointer();
    serve(buildLayout());
    const { user } = await openPositionMode();

    await user.click(
      screen.getByRole('button', { name: 'Invernadero Norte, 600 × 300 cm' })
    );
    const bar = await screen.findByRole('toolbar', {
      name: 'Acciones de selección'
    });
    expect(
      within(bar).getByRole('button', { name: 'Editar' })
    ).toBeInTheDocument();
    const sheet = await openSelectionSheet(user);
    await user.click(within(sheet).getByRole('button', { name: 'Borrar' }));

    expect(await screen.findByRole('alertdialog')).toHaveTextContent(
      '¿Borrar el invernadero «Norte»?'
    );
  });
});
