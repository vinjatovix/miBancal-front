import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import LocationLayoutPage from '../../../../src/pages/locations/LocationLayoutPage/LocationLayoutPage';
import { createGreenhouse } from '../../../../src/services/greenhouses.service';
import { getLocationLayout } from '../../../../src/services/locations.service';
import { ApiError } from '../../../../src/shared/errors/ApiError';
import type { CreateGreenhouseRequest } from '../../../../src/types/Greenhouse/Greenhouse';
import type { LocationLayoutResponse } from '../../../../src/types/Location/LocationLayout';
import {
  buildGreenhouse,
  buildGreenhouseSummary
} from '../../../fixtures/locations/buildGreenhouse';
import {
  buildLocationLayout,
  buildLocationLayoutSummary
} from '../../../fixtures/locations/buildLocationLayout';
import { MODE_NAMES } from '../../../fixtures/layoutModeNames';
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
const mockedCreateGreenhouse = vi.mocked(createGreenhouse);

const PATH = '/locations/:id/layout';
const ROUTE = '/locations/loc-1/layout';

function serveLayout(layout: LocationLayoutResponse) {
  let current = layout;
  mockedGetLocationLayout.mockImplementation(() =>
    Promise.resolve({ layout: current, etag: '"1"' })
  );
  mockedCreateGreenhouse.mockImplementation(
    (_locationId, body: CreateGreenhouseRequest) => {
      current = {
        ...current,
        greenhouses: [
          ...current.greenhouses,
          buildGreenhouseSummary({
            id: body.id,
            name: body.name,
            width: body.width,
            height: body.height,
            position: body.position ?? null
          })
        ]
      };
      return Promise.resolve(buildGreenhouse({ id: body.id, name: body.name }));
    }
  );
}

async function openGreenhousePanel() {
  const user = userEvent.setup();
  renderWithProviders(<LocationLayoutPage />, { path: PATH, route: ROUTE });
  await user.click(
    await screen.findByRole('radio', { name: MODE_NAMES.position })
  );
  await user.click(await screen.findByRole('button', { name: 'Añadir' }));
  await user.click(
    await screen.findByRole('menuitem', { name: 'Invernadero' })
  );
  const dialog = await screen.findByRole('dialog', {
    name: 'Nuevo invernadero'
  });
  return { user, dialog };
}

async function addGreenhouse(name = 'Invernadero norte') {
  const { user, dialog } = await openGreenhousePanel();
  await user.type(within(dialog).getByLabelText('Nombre'), name);
  await user.type(within(dialog).getByLabelText('Ancho (cm)'), '600');
  await user.type(within(dialog).getByLabelText('Largo (cm)'), '300');
  await user.click(within(dialog).getByRole('button', { name: 'Crear' }));
  return dialog;
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('greenhouse creation from the location layout', () => {
  it('sends no request when the name is empty', async () => {
    serveLayout(buildLocationLayout({ unplacedBeds: [] }));
    const { user, dialog } = await openGreenhousePanel();

    await user.type(within(dialog).getByLabelText('Ancho (cm)'), '600');
    await user.type(within(dialog).getByLabelText('Largo (cm)'), '300');
    await user.click(within(dialog).getByRole('button', { name: 'Crear' }));

    expect(within(dialog).getByLabelText('Nombre')).toHaveAccessibleDescription(
      'Escribe un nombre.'
    );
    expect(mockedCreateGreenhouse).toHaveBeenCalledTimes(0);
  });

  it('keeps the panel open with the data and names the overlapping greenhouse', async () => {
    const otherId = '66666666-6666-4666-8666-666666666663';
    serveLayout(
      buildLocationLayout({
        unplacedBeds: [],
        greenhouses: [buildGreenhouseSummary({ id: otherId, name: 'Sur' })]
      })
    );
    mockedCreateGreenhouse.mockRejectedValueOnce(
      new ApiError('Conflict', 409, {
        conflictType: 'greenhouseOverlap',
        greenhouseId: otherId
      })
    );

    const dialog = await addGreenhouse('Norte');

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'El invernadero se solaparía con el invernadero «Sur».'
    );
    expect(dialog).toBeInTheDocument();
    expect(within(dialog).getByLabelText('Nombre')).toHaveValue('Norte');
    expect(within(dialog).getByLabelText('Ancho (cm)')).toHaveValue(600);
    expect(within(dialog).getByLabelText('Largo (cm)')).toHaveValue(300);
    expect(mockedCreateGreenhouse).toHaveBeenCalledTimes(1);
  });

  it('places, selects and announces a greenhouse when there is room', async () => {
    serveLayout(buildLocationLayout({ unplacedBeds: [] }));

    await addGreenhouse();

    const label = await screen.findByRole('button', {
      name: 'Invernadero Invernadero norte, 600 × 300 cm'
    });
    await waitFor(() => expect(label).toHaveAttribute('aria-pressed', 'true'));
    expect(
      await screen.findByText('Invernadero «Invernadero norte» añadido.')
    ).toBeInTheDocument();
    expect(mockedCreateGreenhouse).toHaveBeenCalledTimes(1);
    expect(mockedCreateGreenhouse.mock.calls[0]?.[1].position).not.toBeNull();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('creates the greenhouse unplaced and lists it in the tray when there is no room', async () => {
    serveLayout(
      buildLocationLayout({
        location: buildLocationLayoutSummary({ width: 1000, height: 1000 }),
        placedBeds: [],
        unplacedBeds: [],
        greenhouses: [
          buildGreenhouseSummary({
            id: '66666666-6666-4666-8666-666666666662',
            name: 'Gigante',
            width: 10_000_000,
            height: 10_000_000,
            position: { x: -5_000_000, y: -5_000_000 }
          })
        ]
      })
    );

    await addGreenhouse();

    expect(
      await screen.findByText(
        'Invernadero «Invernadero norte» añadido sin colocar: no hay hueco libre en el plano.'
      )
    ).toBeInTheDocument();
    expect(mockedCreateGreenhouse.mock.calls[0]?.[1].position).toBeNull();
    const [tray] = await screen.findAllByRole('region', {
      name: 'Elementos sin colocar'
    });
    expect(
      await within(tray!).findByText('Invernadero norte')
    ).toBeInTheDocument();
  });
});
