import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest';

import LocationLayoutPage from '../../../../src/pages/locations/LocationLayoutPage/LocationLayoutPage';
import {
  createBed,
  deleteBed,
  getBedForEdit
} from '../../../../src/services/beds.service';
import {
  getLocationLayout,
  updateLocation,
  updateLocationLayout
} from '../../../../src/services/locations.service';
import { ApiError } from '../../../../src/shared/errors/ApiError';
import { locationKeys } from '../../../../src/shared/reactQuery/locationKeys';
import { VALID_TEST_TOKEN } from '../../../fixtures/auth/authFixtures';
import { buildBed } from '../../../fixtures/beds/buildBed';
import { buildLocation } from '../../../fixtures/locations/buildLocation';
import { buildUnknownShape } from '../../../fixtures/beds/buildBedShape';
import { buildGreenhouseSummary } from '../../../fixtures/locations/buildGreenhouse';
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
const mockedUpdateLocation = vi.mocked(updateLocation);
const mockedUpdateLocationLayout = vi.mocked(updateLocationLayout);
const mockedDeleteBed = vi.mocked(deleteBed);
const mockedGetBedForEdit = vi.mocked(getBedForEdit);
const mockedCreateBed = vi.mocked(createBed);

const PATH = '/locations/:id/layout';
const ROUTE = '/locations/loc-1/layout';

beforeEach(() => {
  vi.clearAllMocks();
});

describe('LocationLayoutPage', () => {
  it('shows the loader while the layout is loading', () => {
    mockedGetLocationLayout.mockReturnValueOnce(new Promise(() => {}));

    renderWithProviders(<LocationLayoutPage />, { path: PATH, route: ROUTE });

    expect(screen.getByRole('status')).toBeInTheDocument();
  });

  it('renders the canvas on success', async () => {
    mockedGetLocationLayout.mockResolvedValueOnce({
      layout: buildLocationLayout(),
      etag: '"1"'
    });

    renderWithProviders(<LocationLayoutPage />, { path: PATH, route: ROUTE });

    await waitFor(() => {
      expect(
        screen.getByRole('graphics-document', { name: /Plano a escala/ })
      ).toBeInTheDocument();
    });
  });

  it('renders the layout with the add action when the location has no beds', async () => {
    mockedGetLocationLayout.mockResolvedValueOnce({
      layout: buildLocationLayout({
        location: buildLocationLayoutSummary(),
        placedBeds: [],
        unplacedBeds: []
      }),
      etag: '"1"'
    });

    renderWithProviders(<LocationLayoutPage />, { path: PATH, route: ROUTE });

    expect(
      await screen.findByRole('button', { name: 'Añadir' })
    ).toBeInTheDocument();
    expect(
      screen.queryByText('No hay elementos sin colocar.')
    ).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 2 })).toBeNull();
  });

  it('shows the location name in the compass panel', async () => {
    mockedGetLocationLayout.mockResolvedValueOnce({
      layout: buildLocationLayout({
        location: buildLocationLayoutSummary({ name: 'Huerto del río' })
      }),
      etag: '"1"'
    });

    renderWithProviders(<LocationLayoutPage />, { path: PATH, route: ROUTE });

    const compass = await screen.findByRole('region', {
      name: 'Brújula y orientación cardinal'
    });
    expect(within(compass).getByText('Huerto del río')).toBeInTheDocument();
  });

  it('shows an error state without throwing', async () => {
    mockedGetLocationLayout.mockRejectedValueOnce(new ApiError('Boom', 500));

    renderWithProviders(<LocationLayoutPage />, { path: PATH, route: ROUTE });

    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeInTheDocument();
    });
  });

  it('renders not found for a not found error', async () => {
    mockedGetLocationLayout.mockRejectedValueOnce(new ApiError('Missing', 404));

    renderWithProviders(<LocationLayoutPage />, { path: PATH, route: ROUTE });

    await waitFor(() => {
      expect(
        screen.getByText('Localización no encontrada')
      ).toBeInTheDocument();
    });
    expect(
      screen.getByRole('link', { name: 'Volver a mis ubicaciones' })
    ).toHaveAttribute('href', '/locations');
  });

  it('renders not found when the id param is missing without throwing', () => {
    renderWithProviders(<LocationLayoutPage />, {
      path: '/locations/layout',
      route: '/locations/layout'
    });

    expect(screen.getByText('Localización no encontrada')).toBeInTheDocument();
    expect(mockedGetLocationLayout).not.toHaveBeenCalled();
  });

  it('keeps the properties panel closed and offers edit on demand when selecting a bed in position mode', async () => {
    mockedGetLocationLayout.mockResolvedValueOnce({
      layout: buildLocationLayout(),
      etag: '"1"'
    });
    const user = userEvent.setup();

    renderWithProviders(<LocationLayoutPage />, { path: PATH, route: ROUTE });

    await user.click(
      await screen.findByRole('radio', { name: MODE_NAMES.position })
    );

    const bed = await screen.findByRole('button', {
      name: /^Bancal Bancal Tomates 1,/
    });
    fireEvent.pointerDown(bed, { pointerId: 1, clientX: 0, clientY: 0 });

    await user.click(
      await screen.findByRole('button', {
        name: 'Acciones del bancal Bancal Tomates 1'
      })
    );
    expect(
      await screen.findByRole('menuitem', { name: 'Editar bancal' })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: 'Propiedades del bancal' })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Editar medidas completas' })
    ).not.toBeInTheDocument();
  });

  it('asks for confirmation when leaving position mode with pending changes', async () => {
    mockedGetLocationLayout.mockResolvedValue({
      layout: buildLocationLayout(),
      etag: '"1"'
    });
    const user = userEvent.setup();

    renderWithProviders(<LocationLayoutPage />, { path: PATH, route: ROUTE });

    await waitFor(() => {
      expect(
        screen.getByRole('graphics-document', { name: /Plano a escala/ })
      ).toBeInTheDocument();
    });

    await user.click(screen.getByRole('radio', { name: MODE_NAMES.position }));
    await user.click(
      screen.getByRole('button', {
        name: 'Colocar el bancal Bancal Vivero Auxiliar en el plano'
      })
    );

    expect(
      screen.getAllByRole('button', { name: 'Guardar cambios' })[0]
    ).toBeInTheDocument();

    await user.click(screen.getByRole('radio', { name: MODE_NAMES.read }));
    expect(
      screen.getAllByRole('button', { name: 'Guardar cambios' })[0]
    ).toBeInTheDocument();

    await user.click(
      screen.getAllByRole('button', { name: 'Descartar cambios' })[0]
    );

    expect(
      await screen.findByText('¿Descartar los cambios?')
    ).toBeInTheDocument();
  });

  it('prompts confirmation when switching from position to plants mode with pending changes', async () => {
    const layout = buildLocationLayout();
    mockedGetLocationLayout.mockResolvedValue({
      layout,
      etag: '"1"'
    });
    const user = userEvent.setup();
    renderWithProviders(<LocationLayoutPage />, { path: PATH, route: ROUTE });

    await screen.findByRole('heading', {
      name: 'Disposición de Huerto de casa'
    });

    await user.click(screen.getByRole('radio', { name: MODE_NAMES.position }));
    await user.click(
      screen.getByRole('button', {
        name: 'Colocar el bancal Bancal Vivero Auxiliar en el plano'
      })
    );

    expect(
      screen.getAllByRole('button', { name: 'Guardar cambios' })[0]
    ).toBeInTheDocument();

    await user.click(screen.getByRole('radio', { name: MODE_NAMES.plants }));

    expect(
      await screen.findByText('¿Descartar los cambios?')
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Descartar' }));

    expect(
      await screen.findByRole('radio', { name: MODE_NAMES.plants })
    ).toHaveAttribute('aria-checked', 'true');
  });

  it('deletes selected bed and invalidates layout query', async () => {
    const layout = buildLocationLayout();
    mockedGetLocationLayout.mockResolvedValue({
      layout,
      etag: '"1"'
    });
    const placedBed = layout.placedBeds[0]!;
    mockedGetBedForEdit.mockResolvedValue({
      bed: buildBed({
        id: placedBed.id,
        name: placedBed.name,
        plantInstances: []
      }),
      etag: '"bed-etag-1"'
    });
    mockedDeleteBed.mockResolvedValue(undefined);
    const user = userEvent.setup();

    const { queryClient } = renderWithProviders(<LocationLayoutPage />, {
      path: PATH,
      route: ROUTE,
      initialToken: VALID_TEST_TOKEN
    });

    await user.click(
      await screen.findByRole('radio', { name: MODE_NAMES.position })
    );

    const bed = await screen.findByRole('button', {
      name: new RegExp(placedBed.name)
    });
    fireEvent.pointerDown(bed, { pointerId: 1, clientX: 0, clientY: 0 });

    await user.click(
      await screen.findByRole('button', { name: /^Acciones del bancal/ })
    );
    const deleteBtn = await screen.findByRole('menuitem', {
      name: 'Eliminar bancal'
    });
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');

    await user.click(deleteBtn);

    const confirmModal = await screen.findByRole('alertdialog', {
      name: '¿Eliminar el bancal?'
    });
    const confirmBtn = within(confirmModal).getByRole('button', {
      name: 'Eliminar'
    });
    await user.click(confirmBtn);

    await waitFor(() => {
      expect(mockedDeleteBed).toHaveBeenCalledWith(
        placedBed.id,
        '"bed-etag-1"'
      );
    });
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: locationKeys.layout('loc-1')
    });
  });

  it('opens bed creation from the designer toolbar', async () => {
    mockedGetLocationLayout.mockResolvedValue({
      layout: buildLocationLayout(),
      etag: '"1"'
    });
    const user = userEvent.setup();
    renderWithProviders(<LocationLayoutPage />, { path: PATH, route: ROUTE });
    const toolbar = await screen.findByRole('toolbar', {
      name: 'Modo del diseñador'
    });

    await user.click(within(toolbar).getByRole('button', { name: 'Añadir' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Bancal' }));

    expect(
      await screen.findByLabelText('Nombre del bancal')
    ).toBeInTheDocument();
  });

  it('invalidates layout query when a new bed is created', async () => {
    mockedGetLocationLayout.mockResolvedValue({
      layout: buildLocationLayout(),
      etag: '"1"'
    });
    const createdBed = buildBed({
      id: 'bed-new-999',
      name: 'Bancal Zanahorias'
    });
    mockedCreateBed.mockResolvedValue({
      bed: createdBed,
      etag: '"new-etag"'
    });
    const user = userEvent.setup();

    const { queryClient } = renderWithProviders(<LocationLayoutPage />, {
      path: PATH,
      route: ROUTE
    });

    const addButton = await screen.findByRole('button', {
      name: 'Añadir'
    });
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');

    await user.click(addButton);
    await user.click(await screen.findByRole('menuitem', { name: 'Bancal' }));

    const nameInput = await screen.findByLabelText('Nombre del bancal');
    await user.type(nameInput, 'Bancal Zanahorias');
    await user.type(screen.getByLabelText('Ancho (cm)'), '100');
    await user.type(screen.getByLabelText('Largo (cm)'), '200');
    await user.type(screen.getByLabelText('Profundidad (cm)'), '30');

    await user.click(screen.getByRole('button', { name: 'Crear' }));

    await waitFor(() => {
      expect(mockedCreateBed).toHaveBeenCalled();
    });
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: locationKeys.layout('loc-1')
    });
  });

  it('updates live azimuth and heading in compass hud when rotating a bed', async () => {
    mockedGetLocationLayout.mockResolvedValueOnce({
      layout: buildLocationLayout(),
      etag: '"1"'
    });
    const user = userEvent.setup();

    renderWithProviders(<LocationLayoutPage />, { path: PATH, route: ROUTE });

    const modeToggle = await screen.findByRole('radio', {
      name: MODE_NAMES.position
    });
    await user.click(modeToggle);

    const bed = await screen.findByRole('button', {
      name: /^Bancal Bancal Tomates 1,/
    });
    fireEvent.pointerDown(bed, { pointerId: 1, clientX: 0, clientY: 0 });

    expect(
      await screen.findByText('Rumbo del bancal: 135° Sureste')
    ).toBeInTheDocument();

    await user.keyboard('r');

    expect(
      await screen.findByText('Rumbo del bancal: 225° Suroeste')
    ).toBeInTheDocument();
  });

  it('calibrates terrain north and saves with toast feedback when no bed is selected', async () => {
    mockedGetLocationLayout.mockResolvedValueOnce({
      layout: buildLocationLayout(),
      etag: '"1"'
    });
    mockedUpdateLocation.mockResolvedValueOnce({
      location: buildLocation({ id: 'loc-1', northAngle: 60 }),
      etag: '"etag-2"'
    });
    const user = userEvent.setup();

    renderWithProviders(<LocationLayoutPage />, { path: PATH, route: ROUTE });

    const modeToggle = await screen.findByRole('radio', {
      name: MODE_NAMES.position
    });
    await user.click(modeToggle);

    const compassDial = await screen.findByRole('spinbutton', {
      name: 'Norte del terreno: 45°'
    });
    await user.click(compassDial);
    await user.keyboard('{Shift>}{ArrowUp}{/Shift}');

    expect(
      await screen.findByText('Norte del terreno: 60°')
    ).toBeInTheDocument();

    const saveNorthBtn = screen.getByRole('button', {
      name: 'Guardar'
    });
    await user.click(saveNorthBtn);

    await waitFor(() => {
      expect(mockedUpdateLocation).toHaveBeenCalledWith(
        'loc-1',
        { northAngle: 60 },
        '"1"'
      );
    });

    expect(
      await screen.findByText(
        'Orientación Norte de la localización guardada correctamente'
      )
    ).toBeInTheDocument();
  });

  it('renders the viewport controls in the floating canvas dock', async () => {
    mockedGetLocationLayout.mockResolvedValueOnce({
      layout: buildLocationLayout(),
      etag: '"1"'
    });

    renderWithProviders(<LocationLayoutPage />, { path: PATH, route: ROUTE });

    const dock = await screen.findByRole('toolbar', {
      name: 'Controles del lienzo'
    });

    expect(
      within(dock).getByRole('button', { name: 'Acercar' })
    ).toBeInTheDocument();
    expect(
      within(dock).getByRole('button', {
        name: 'Centrar y restablecer el zoom'
      })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('toolbar', { name: 'Controles del plano' })
    ).not.toBeInTheDocument();
  });

  it('calibrates terrain north when dragging compass dial in position mode', async () => {
    mockedGetLocationLayout.mockResolvedValueOnce({
      layout: buildLocationLayout({
        location: buildLocationLayoutSummary({ id: 'loc-1', northAngle: 0 })
      }),
      etag: '"1"'
    });
    const user = userEvent.setup();

    renderWithProviders(<LocationLayoutPage />, { path: PATH, route: ROUTE });

    const modeToggle = await screen.findByRole('radio', {
      name: MODE_NAMES.position
    });
    await user.click(modeToggle);

    const compassDial = await screen.findByRole('spinbutton', {
      name: 'Norte estándar del plano (0°)'
    });
    vi.spyOn(compassDial, 'getBoundingClientRect').mockReturnValue({
      left: 100,
      top: 100,
      width: 100,
      height: 100,
      right: 200,
      bottom: 200,
      x: 100,
      y: 100,
      toJSON: () => {}
    });

    fireEvent.pointerDown(compassDial, {
      clientX: 150,
      clientY: 150,
      button: 0
    });
    fireEvent.pointerMove(compassDial, {
      clientX: 200,
      clientY: 150
    });

    expect(
      await screen.findByText('Norte del terreno: 90°')
    ).toBeInTheDocument();
  });

  it('opens with cardinal edge badges hidden and shows them when toggling orientation on', async () => {
    mockedGetLocationLayout.mockResolvedValueOnce({
      layout: buildLocationLayout(),
      etag: '"1"'
    });
    const user = userEvent.setup();

    const { container } = renderWithProviders(<LocationLayoutPage />, {
      path: PATH,
      route: ROUTE
    });

    const bed = await screen.findByRole('button', {
      name: /^Bancal Bancal Tomates 1,/
    });
    fireEvent.pointerDown(bed, { pointerId: 1, clientX: 0, clientY: 0 });

    await user.click(screen.getByRole('button', { name: 'Capas' }));
    const toggleCardinalBtn = screen.getByRole('switch', {
      name: 'Orientación cardinal'
    });
    expect(toggleCardinalBtn).toHaveAttribute('aria-checked', 'false');
    expect(
      container.querySelectorAll('.layout-bed-cardinal-labels__badge')
    ).toHaveLength(0);

    await user.click(toggleCardinalBtn);

    expect(toggleCardinalBtn).toHaveAttribute('aria-checked', 'true');
    expect(
      container.querySelectorAll('.layout-bed-cardinal-labels__badge')
    ).toHaveLength(4);
  });

  it('hides cardinal edge badges when toggling orientation back off without hiding compass HUD', async () => {
    mockedGetLocationLayout.mockResolvedValueOnce({
      layout: buildLocationLayout(),
      etag: '"1"'
    });
    const user = userEvent.setup();

    const { container } = renderWithProviders(<LocationLayoutPage />, {
      path: PATH,
      route: ROUTE
    });

    const bed = await screen.findByRole('button', {
      name: /^Bancal Bancal Tomates 1,/
    });
    fireEvent.pointerDown(bed, { pointerId: 1, clientX: 0, clientY: 0 });

    await user.click(screen.getByRole('button', { name: 'Capas' }));
    const toggleCardinalBtn = screen.getByRole('switch', {
      name: 'Orientación cardinal'
    });
    await user.click(toggleCardinalBtn);
    expect(
      container.querySelectorAll('.layout-bed-cardinal-labels__badge')
    ).toHaveLength(4);

    await user.click(toggleCardinalBtn);

    expect(toggleCardinalBtn).toHaveAttribute('aria-checked', 'false');
    expect(
      container.querySelectorAll('.layout-bed-cardinal-labels__badge')
    ).toHaveLength(0);
    expect(
      screen.getByRole('region', { name: 'Brújula y orientación cardinal' })
    ).toBeInTheDocument();
  });

  it('displays planting tools and allows switching modes and brush patterns in planting mode', async () => {
    mockedGetLocationLayout.mockResolvedValueOnce({
      layout: buildLocationLayout(),
      etag: '"1"'
    });
    const user = userEvent.setup();

    renderWithProviders(<LocationLayoutPage />, { path: PATH, route: ROUTE });

    const plantingRadio = await screen.findByRole('radio', {
      name: MODE_NAMES.plants
    });
    await user.click(plantingRadio);

    expect(
      screen.getByRole('toolbar', {
        name: 'Herramientas de siembra y selección'
      })
    ).toBeInTheDocument();

    const brushToolBtn = screen.getByRole('button', {
      name: /Brochas de siembra/i
    });
    await user.click(brushToolBtn);

    expect(brushToolBtn).toHaveAttribute('aria-pressed', 'true');
    expect(
      screen.getByRole('button', { name: 'Hilera simple' })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Doble hilera' })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Tresbolillo (triangular)' })
    ).toBeInTheDocument();

    const doubleRowBtn = screen.getByRole('button', { name: 'Doble hilera' });
    await user.click(doubleRowBtn);
    expect(doubleRowBtn).toHaveAttribute('aria-pressed', 'true');
  });

  it('offers save and discard actions in planting mode, disabled without pending changes', async () => {
    mockedGetLocationLayout.mockResolvedValueOnce({
      layout: buildLocationLayout(),
      etag: '"1"'
    });
    const user = userEvent.setup();

    renderWithProviders(<LocationLayoutPage />, { path: PATH, route: ROUTE });

    await user.click(
      await screen.findByRole('radio', { name: MODE_NAMES.plants })
    );

    expect(
      screen.getByRole('button', { name: 'Descartar cambios' })
    ).toBeDisabled();
    expect(
      screen.getByRole('button', { name: 'Guardar cambios' })
    ).toBeDisabled();
  });

  it('offers save and discard actions in position mode, disabled without pending changes', async () => {
    mockedGetLocationLayout.mockResolvedValueOnce({
      layout: buildLocationLayout(),
      etag: '"1"'
    });
    const user = userEvent.setup();

    renderWithProviders(<LocationLayoutPage />, { path: PATH, route: ROUTE });

    await user.click(
      await screen.findByRole('radio', { name: MODE_NAMES.position })
    );

    expect(
      screen.getByRole('button', { name: 'Descartar cambios' })
    ).toBeDisabled();
    expect(
      screen.getByRole('button', { name: 'Guardar cambios' })
    ).toBeDisabled();
  });

  it('preserves camera zoom and viewport transform when toggling between read and position modes', async () => {
    mockedGetLocationLayout.mockResolvedValueOnce({
      layout: buildLocationLayout(),
      etag: '"1"'
    });
    const user = userEvent.setup();

    const { container } = renderWithProviders(<LocationLayoutPage />, {
      path: PATH,
      route: ROUTE
    });

    await screen.findByRole('graphics-document', { name: /Plano a escala/ });
    const readTransform = () =>
      container
        .querySelector('[transform*="scale("]')
        ?.getAttribute('transform');
    await user.click(await screen.findByRole('button', { name: 'Acercar' }));
    const transformAfterZoom = readTransform();
    expect(transformAfterZoom).toMatch(/scale\(/);

    await user.click(screen.getByRole('radio', { name: MODE_NAMES.position }));
    expect(readTransform()).toBe(transformAfterZoom);

    await user.click(screen.getByRole('radio', { name: MODE_NAMES.read }));
    expect(readTransform()).toBe(transformAfterZoom);
  });

  it('rotates selected bed on key R and unplaces it on key U in position mode', async () => {
    mockedGetLocationLayout.mockResolvedValueOnce({
      layout: buildLocationLayout(),
      etag: '"1"'
    });
    const user = userEvent.setup();

    renderWithProviders(<LocationLayoutPage />, { path: PATH, route: ROUTE });

    const modeToggle = await screen.findByRole('radio', {
      name: MODE_NAMES.position
    });
    await user.click(modeToggle);

    const bed = await screen.findByRole('button', {
      name: /^Bancal Bancal Tomates 1,/
    });
    fireEvent.pointerDown(bed, { pointerId: 1, clientX: 0, clientY: 0 });

    expect(
      await screen.findByText('Rumbo del bancal: 135° Sureste')
    ).toBeInTheDocument();

    await user.keyboard('r');
    expect(
      await screen.findByText('Rumbo del bancal: 225° Suroeste')
    ).toBeInTheDocument();

    await user.keyboard('u');
    expect(
      screen.getByRole('button', {
        name: 'Colocar el bancal Bancal Tomates 1 en el plano'
      })
    ).toBeInTheDocument();
  });

  it('displays success toast when saving a new bed placement in position mode', async () => {
    const layout = buildLocationLayout();
    mockedGetLocationLayout.mockResolvedValue({
      layout,
      etag: '"1"'
    });
    mockedUpdateLocationLayout.mockResolvedValueOnce({ layout, etag: '"2"' });
    const user = userEvent.setup();
    renderWithProviders(<LocationLayoutPage />, { path: PATH, route: ROUTE });

    await user.click(
      await screen.findByRole('radio', { name: MODE_NAMES.position })
    );
    await user.click(
      screen.getByRole('button', {
        name: 'Colocar el bancal Bancal Vivero Auxiliar en el plano'
      })
    );
    const saveButton = screen.getAllByRole('button', {
      name: 'Guardar cambios'
    })[0]!;
    await user.click(saveButton);

    expect(await screen.findByText('Cambios guardados.')).toBeInTheDocument();
  });

  it('saves a moved bed with one layout request and draws the returned position', async () => {
    const bedId = buildPlacedBed().id;
    const layout = buildLocationLayout({
      placedBeds: [
        buildPlacedBed({ position: { x: 150, y: 200 }, rotation: 0 })
      ],
      unplacedBeds: [],
      greenhouses: [buildGreenhouseSummary({ position: { x: 2000, y: 0 } })]
    });
    mockedGetLocationLayout.mockResolvedValue({ layout, etag: '"1"' });
    mockedUpdateLocationLayout.mockImplementationOnce((_id, body) => {
      const position = body.beds?.[0]?.position ?? { x: 0, y: 0 };
      return Promise.resolve({
        layout: buildLocationLayout({
          ...layout,
          placedBeds: [buildPlacedBed({ position, rotation: 0 })]
        }),
        etag: '"2"'
      });
    });
    const user = userEvent.setup();
    renderWithProviders(<LocationLayoutPage />, { path: PATH, route: ROUTE });

    await user.click(
      await screen.findByRole('radio', { name: MODE_NAMES.position })
    );
    const bed = await screen.findByRole('button', {
      name: /^Bancal Bancal Tomates 1,/
    });
    expect(
      screen.getByRole('button', {
        name: 'Invernadero Invernadero norte, 600 × 300 cm'
      })
    ).toBeInTheDocument();
    bed.focus();
    await user.keyboard('{Shift>}{ArrowRight}{ArrowRight}{/Shift}');
    await user.click(
      screen.getAllByRole('button', { name: 'Guardar cambios' })[0]!
    );

    expect(await screen.findByText('Cambios guardados.')).toBeInTheDocument();
    expect(mockedUpdateLocationLayout).toHaveBeenCalledTimes(1);
    const [, body, etag] = mockedUpdateLocationLayout.mock.calls[0]!;
    expect(etag).toBe('"1"');
    expect(body.greenhouses).toBeUndefined();
    expect(body.beds).toHaveLength(1);
    const sent = body.beds?.[0];
    expect(sent).toMatchObject({ id: bedId });
    expect(sent).not.toHaveProperty('rotation');
    expect(sent?.position?.x).toBeGreaterThan(150);
    expect(mockedGetLocationLayout).toHaveBeenCalledTimes(1);
    expect(bed.querySelector('g')?.getAttribute('transform')).toBe(
      `translate(${sent?.position?.x} ${sent?.position?.y}) rotate(0)`
    );
  });

  it('shows the tray with an unplaced greenhouse when no bed is unplaced', async () => {
    mockedGetLocationLayout.mockResolvedValueOnce({
      layout: buildLocationLayout({
        unplacedBeds: [],
        greenhouses: [buildGreenhouseSummary({ position: null })]
      }),
      etag: '"1"'
    });

    renderWithProviders(<LocationLayoutPage />, { path: PATH, route: ROUTE });

    const [tray] = await screen.findAllByRole('region', {
      name: 'Elementos sin colocar'
    });
    expect(within(tray!).getByText('Invernadero norte')).toBeInTheDocument();
  });

  it('draws, selects and drags a bed with an unknown shape as its rectangle', async () => {
    const consoleError = vi.spyOn(console, 'error');
    stubPointerCapture();
    onTestFinished(() => {
      consoleError.mockRestore();
      restorePointerCapture();
    });
    mockedGetLocationLayout.mockResolvedValue({
      layout: buildLocationLayout({
        placedBeds: [
          buildPlacedBed({
            name: 'Bancal Poligonal',
            shape: buildUnknownShape(),
            rotation: 0
          })
        ],
        unplacedBeds: []
      }),
      etag: '"1"'
    });
    const user = userEvent.setup();

    renderWithProviders(<LocationLayoutPage />, { path: PATH, route: ROUTE });

    await user.click(
      await screen.findByRole('radio', { name: MODE_NAMES.position })
    );
    const bed = await screen.findByRole('button', {
      name: 'Bancal Bancal Poligonal, 120 por 240 centímetros'
    });
    expect(bed.querySelector('polygon')).not.toBeNull();

    const mouse = { pointerId: 1, pointerType: 'mouse' };
    fireEvent.pointerDown(bed, { ...mouse, clientX: 0, clientY: 0 });
    fireEvent.pointerMove(bed, { ...mouse, clientX: 40, clientY: 30 });
    fireEvent.pointerUp(bed, { ...mouse, clientX: 40, clientY: 30 });

    expect(
      await screen.findByRole('button', {
        name: 'Acciones del bancal Bancal Poligonal'
      })
    ).toBeInTheDocument();
    expect(
      screen.getAllByRole('button', { name: 'Guardar cambios' })[0]
    ).toBeEnabled();
    expect(consoleError).not.toHaveBeenCalled();
  });
});
