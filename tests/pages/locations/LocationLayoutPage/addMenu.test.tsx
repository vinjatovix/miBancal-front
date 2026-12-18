import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import LocationLayoutPage from '../../../../src/pages/locations/LocationLayoutPage/LocationLayoutPage';
import {
  getLocationLayout,
  updateLocationLayout
} from '../../../../src/services/locations.service';
import { createBed } from '../../../../src/services/beds.service';
import { getWeatherForecast } from '../../../../src/services/weather.service';
import { buildBed } from '../../../fixtures/beds/buildBed';
import {
  buildLocationLayout,
  buildUnplacedBed
} from '../../../fixtures/locations/buildLocationLayout';
import { buildWeatherForecast } from '../../../fixtures/weather/buildWeather';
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
  getLocationForEdit: vi.fn(),
  updateLocation: vi.fn(),
  getAnomalyOutlook: vi.fn(),
  updateLocationLayout: vi.fn()
}));

vi.mock('../../../../src/services/weather.service', () => ({
  getWeatherForecast: vi.fn(),
  getWeatherHistory: vi.fn()
}));

vi.mock('../../../../src/services/beds.service', () => ({
  createBed: vi.fn(),
  deleteBed: vi.fn(),
  getBedForEdit: vi.fn(),
  getBedList: vi.fn().mockResolvedValue([]),
  updateBed: vi.fn()
}));

vi.mock('../../../../src/services/plantRelations.service', () => ({
  getPlantRelationsForPlants: vi.fn().mockResolvedValue([])
}));

vi.mock('../../../../src/services/plants.service', () => ({
  getPlantsByIds: vi.fn().mockResolvedValue(new Map())
}));

const PATH = '/locations/:id/layout';
const ROUTE = '/locations/loc-1/layout';
const mockedGetLocationLayout = vi.mocked(getLocationLayout);

beforeEach(() => {
  vi.clearAllMocks();
  stubPointerCapture();
  mockedGetLocationLayout.mockResolvedValue({
    layout: buildLocationLayout(),
    etag: '"1"'
  });
  vi.mocked(getWeatherForecast).mockResolvedValue(buildWeatherForecast());
});

afterEach(() => {
  restorePointerCapture();
});

describe('LocationLayoutPage unified add menu (US1)', () => {
  it('renders exactly one "Añadir" button and no legacy creation buttons in view mode', async () => {
    renderWithProviders(<LocationLayoutPage />, { path: PATH, route: ROUTE });

    expect(
      await screen.findByRole('button', { name: 'Añadir' })
    ).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Añadir' })).toHaveLength(1);
    expect(screen.queryByRole('button', { name: 'Nuevo bancal' })).toBeNull();
    expect(
      screen.queryByRole('button', { name: 'Añadir invernadero' })
    ).toBeNull();
  });

  it('renders the menu with two groups and four options when opened', async () => {
    const user = userEvent.setup();
    renderWithProviders(<LocationLayoutPage />, { path: PATH, route: ROUTE });
    const addButton = await screen.findByRole('button', { name: 'Añadir' });

    await user.click(addButton);

    const menu = screen.getByRole('menu', { name: 'Añadir al plano' });
    const growingGroup = within(menu).getByRole('group', {
      name: 'Espacios de cultivo'
    });
    const structuresGroup = within(menu).getByRole('group', {
      name: 'Estructuras'
    });
    expect(
      within(growingGroup).getByRole('menuitem', { name: 'Bancal' })
    ).toBeInTheDocument();
    expect(
      within(growingGroup).getByRole('menuitem', {
        name: 'Maceta o contenedor'
      })
    ).toBeInTheDocument();
    expect(
      within(growingGroup).getByRole('menuitem', { name: 'Semillero' })
    ).toBeInTheDocument();
    expect(
      within(structuresGroup).getByRole('menuitem', { name: 'Invernadero' })
    ).toBeInTheDocument();
  });

  it('closes menu and returns focus to "Añadir" button on Escape', async () => {
    const user = userEvent.setup();
    renderWithProviders(<LocationLayoutPage />, { path: PATH, route: ROUTE });
    const addButton = await screen.findByRole('button', { name: 'Añadir' });

    await user.click(addButton);
    await user.keyboard('{Escape}');

    expect(
      screen.queryByRole('menu', { name: 'Añadir al plano' })
    ).not.toBeInTheDocument();
    expect(document.activeElement).toBe(addButton);
  });

  it('omits "Añadir" button in plants mode', async () => {
    const user = userEvent.setup();
    renderWithProviders(<LocationLayoutPage />, { path: PATH, route: ROUTE });
    const plantsRadio = await screen.findByRole('radio', { name: 'Sembrar' });

    await user.click(plantsRadio);

    expect(screen.queryByRole('button', { name: 'Añadir' })).toBeNull();
  });

  it('omits "Añadir" button when weather tab is active', async () => {
    const user = userEvent.setup();
    renderWithProviders(<LocationLayoutPage />, { path: PATH, route: ROUTE });
    const weatherTab = await screen.findByRole('tab', { name: 'Clima' });

    await user.click(weatherTab);

    expect(screen.queryByRole('button', { name: 'Añadir' })).toBeNull();
  });

  it('shows the dirty-layout notice and opens no dialog when choosing an option with unsaved changes', async () => {
    const user = userEvent.setup();
    renderWithProviders(<LocationLayoutPage />, { path: PATH, route: ROUTE });
    const positionRadio = await screen.findByRole('radio', { name: 'Colocar' });
    await user.click(positionRadio);
    const bed = screen.getByRole('button', {
      name: /^Bancal Bancal Tomates 1,/
    });
    fireEvent.pointerDown(bed, { pointerId: 1, clientX: 0, clientY: 0 });
    fireEvent.pointerUp(bed, { pointerId: 1, clientX: 0, clientY: 0 });
    await user.keyboard('r');
    await user.click(screen.getByRole('button', { name: 'Añadir' }));

    await user.click(screen.getByRole('menuitem', { name: 'Invernadero' }));

    expect(
      await screen.findByText(
        'Guarda o descarta los cambios del plano antes de añadir.'
      )
    ).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('shows the saving notice and opens no dialog when choosing an option while the layout saves', async () => {
    vi.mocked(updateLocationLayout).mockReturnValue(new Promise(() => {}));
    const user = userEvent.setup();
    renderWithProviders(<LocationLayoutPage />, { path: PATH, route: ROUTE });
    await user.click(await screen.findByRole('radio', { name: 'Colocar' }));
    const bed = screen.getByRole('button', {
      name: /^Bancal Bancal Tomates 1,/
    });
    fireEvent.pointerDown(bed, { pointerId: 1, clientX: 0, clientY: 0 });
    fireEvent.pointerUp(bed, { pointerId: 1, clientX: 0, clientY: 0 });
    await user.keyboard('r');
    await user.click(
      screen.getAllByRole('button', { name: 'Guardar disposición' })[0]!
    );
    await user.click(screen.getByRole('button', { name: 'Añadir' }));

    await user.click(screen.getByRole('menuitem', { name: 'Invernadero' }));

    expect(
      await screen.findByText('Espera a que termine el guardado del plano.')
    ).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it.each([
    ['Bancal', 'Nuevo bancal'],
    ['Invernadero', 'Nuevo invernadero']
  ])(
    'returns focus to "Añadir" after closing the form opened from "%s"',
    async (option, dialogName) => {
      const user = userEvent.setup();
      renderWithProviders(<LocationLayoutPage />, { path: PATH, route: ROUTE });
      const addButton = await screen.findByRole('button', { name: 'Añadir' });
      await user.click(addButton);
      await user.click(screen.getByRole('menuitem', { name: option }));
      await screen.findByRole('dialog', { name: dialogName });

      await user.keyboard('{Escape}');

      await waitFor(() => {
        expect(
          screen.queryByRole('dialog', { name: dialogName })
        ).not.toBeInTheDocument();
      });
      await waitFor(() => expect(document.activeElement).toBe(addButton));
    }
  );

  it.each([
    ['Bancal', 'Nombre del bancal'],
    ['Maceta o contenedor', 'Nombre de la maceta o contenedor'],
    ['Semillero', 'Nombre del semillero']
  ])(
    'opens the growing space creation form when selecting "%s"',
    async (option, nameLabel) => {
      const user = userEvent.setup();
      renderWithProviders(<LocationLayoutPage />, { path: PATH, route: ROUTE });
      const addButton = await screen.findByRole('button', { name: 'Añadir' });

      await user.click(addButton);
      await user.click(screen.getByRole('menuitem', { name: option }));

      expect(await screen.findByLabelText(nameLabel)).toBeInTheDocument();
    }
  );

  it('opens the greenhouse form in the side panel when selecting "Invernadero"', async () => {
    const user = userEvent.setup();
    renderWithProviders(<LocationLayoutPage />, { path: PATH, route: ROUTE });
    const addButton = await screen.findByRole('button', { name: 'Añadir' });

    await user.click(addButton);
    await user.click(screen.getByRole('menuitem', { name: 'Invernadero' }));

    const dialog = await screen.findByRole('dialog', {
      name: 'Nuevo invernadero'
    });
    expect(dialog.closest('.drawer-panel')).toHaveClass('drawer-open');
    expect(screen.getAllByRole('dialog')).toEqual([dialog]);
  });
});

describe('LocationLayoutPage growing space creation (US2)', () => {
  async function chooseOption(
    user: ReturnType<typeof userEvent.setup>,
    option: string
  ) {
    await user.click(await screen.findByRole('button', { name: 'Añadir' }));
    await user.click(screen.getByRole('menuitem', { name: option }));
  }

  it('opens the container form from the menu', async () => {
    const user = userEvent.setup();
    renderWithProviders(<LocationLayoutPage />, { path: PATH, route: ROUTE });

    await chooseOption(user, 'Maceta o contenedor');

    expect(
      await screen.findByRole('dialog', { name: 'Nueva maceta o contenedor' })
    ).toBeInTheDocument();
  });

  it('creates a pot in the layout location and selects it in the tray', async () => {
    const created = buildBed({ id: 'bed-albahaca', name: 'Albahaca' });
    vi.mocked(createBed).mockResolvedValue({ bed: created, etag: '"1"' });
    const user = userEvent.setup();
    renderWithProviders(<LocationLayoutPage />, { path: PATH, route: ROUTE });
    await chooseOption(user, 'Maceta o contenedor');
    await user.type(
      await screen.findByLabelText('Nombre de la maceta o contenedor'),
      'Albahaca'
    );
    await user.type(screen.getByLabelText('Diámetro (cm)'), '40');
    await user.type(
      screen.getByLabelText('Profundidad de sustrato (cm)'),
      '35'
    );
    mockedGetLocationLayout.mockResolvedValue({
      layout: buildLocationLayout({
        unplacedBeds: [
          buildUnplacedBed(),
          buildUnplacedBed({ id: 'bed-albahaca', name: 'Albahaca' })
        ]
      }),
      etag: '"2"'
    });

    await user.click(screen.getByRole('button', { name: 'Crear' }));

    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Nueva maceta o contenedor' })
      ).not.toBeInTheDocument()
    );
    expect(createBed).toHaveBeenCalledTimes(1);
    expect(vi.mocked(createBed).mock.calls[0]![0]).toMatchObject({
      bedType: 'container',
      locationId: 'loc-1'
    });
    expect(
      await screen.findByRole('listitem', { current: true })
    ).toHaveTextContent('Albahaca');
  });

  it('returns focus to "Añadir" when the panel closes with Escape', async () => {
    const user = userEvent.setup();
    renderWithProviders(<LocationLayoutPage />, { path: PATH, route: ROUTE });
    await chooseOption(user, 'Maceta o contenedor');
    await screen.findByRole('dialog', { name: 'Nueva maceta o contenedor' });

    await user.keyboard('{Escape}');

    await waitFor(() =>
      expect(document.activeElement).toBe(
        screen.getByRole('button', { name: 'Añadir' })
      )
    );
  });

  it('starts the next form empty after closing one with data', async () => {
    const user = userEvent.setup();
    renderWithProviders(<LocationLayoutPage />, { path: PATH, route: ROUTE });
    await chooseOption(user, 'Maceta o contenedor');
    await user.type(
      await screen.findByLabelText('Nombre de la maceta o contenedor'),
      'Albahaca'
    );
    await user.click(
      screen.getByRole('button', { name: 'Cerrar panel de creación' })
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

    await chooseOption(user, 'Semillero');

    expect(await screen.findByLabelText('Nombre del semillero')).toHaveValue(
      ''
    );
  });

  it('opens the bed form from the empty layout state', async () => {
    mockedGetLocationLayout.mockResolvedValue({
      layout: buildLocationLayout({ placedBeds: [], unplacedBeds: [] }),
      etag: '"1"'
    });
    const user = userEvent.setup();
    renderWithProviders(<LocationLayoutPage />, { path: PATH, route: ROUTE });

    await user.click(
      await screen.findByRole('button', { name: 'Crear nuevo bancal' })
    );

    expect(
      await screen.findByRole('dialog', { name: 'Nuevo bancal' })
    ).toBeInTheDocument();
  });
});
