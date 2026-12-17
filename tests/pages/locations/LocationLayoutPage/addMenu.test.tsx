import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import LocationLayoutPage from '../../../../src/pages/locations/LocationLayoutPage/LocationLayoutPage';
import {
  getLocationLayout,
  updateLocationLayout
} from '../../../../src/services/locations.service';
import { getWeatherForecast } from '../../../../src/services/weather.service';
import { buildLocationLayout } from '../../../fixtures/locations/buildLocationLayout';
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
    expect(
      screen.queryByRole('dialog', { name: 'Añadir invernadero' })
    ).not.toBeInTheDocument();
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
    expect(
      screen.queryByRole('dialog', { name: 'Añadir invernadero' })
    ).not.toBeInTheDocument();
  });

  it.each([
    ['Bancal', 'Nuevo bancal'],
    ['Invernadero', 'Añadir invernadero']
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
      expect(document.activeElement).toBe(addButton);
    }
  );

  it.each(['Bancal', 'Maceta o contenedor', 'Semillero'])(
    'opens the growing space creation form when selecting "%s"',
    async (option) => {
      const user = userEvent.setup();
      renderWithProviders(<LocationLayoutPage />, { path: PATH, route: ROUTE });
      const addButton = await screen.findByRole('button', { name: 'Añadir' });

      await user.click(addButton);
      await user.click(screen.getByRole('menuitem', { name: option }));

      expect(
        await screen.findByLabelText('Nombre del bancal')
      ).toBeInTheDocument();
    }
  );

  it('opens greenhouse creation dialog when selecting "Invernadero"', async () => {
    const user = userEvent.setup();
    renderWithProviders(<LocationLayoutPage />, { path: PATH, route: ROUTE });
    const addButton = await screen.findByRole('button', { name: 'Añadir' });

    await user.click(addButton);
    await user.click(screen.getByRole('menuitem', { name: 'Invernadero' }));

    expect(
      await screen.findByRole('dialog', { name: 'Añadir invernadero' })
    ).toBeInTheDocument();
  });
});
