import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import LocationLayoutPage from '../../../../src/pages/locations/LocationLayoutPage/LocationLayoutPage';
import { getLocationLayout } from '../../../../src/services/locations.service';
import { getPlantRelationsForPlants } from '../../../../src/services/plantRelations.service';
import { getPlantsByIds } from '../../../../src/services/plants.service';
import { ApiError } from '../../../../src/shared/errors/ApiError';
import { VALID_TEST_TOKEN } from '../../../fixtures/auth/authFixtures';
import {
  buildLayoutCrop,
  buildLocationLayout,
  buildLocationLayoutWithoutNorth,
  buildPlacedBed
} from '../../../fixtures/locations/buildLocationLayout';
import { buildPlantLayoutInfo } from '../../../fixtures/plants/buildPlantLayoutInfo';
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

vi.mock('../../../../src/services/plantRelations.service', () => ({
  getPlantRelationsForPlants: vi.fn()
}));

const mockedGetLocationLayout = vi.mocked(getLocationLayout);
const mockedGetPlants = vi.mocked(getPlantsByIds);
const mockedGetRelations = vi.mocked(getPlantRelationsForPlants);

const PATH = '/locations/:id/layout';
const ROUTE = '/locations/loc-1/layout';
const PLANT_ID = 'plant-tomato';
const BED = buildPlacedBed({
  crops: [
    buildLayoutCrop({
      id: 'crop-1',
      plantId: PLANT_ID,
      position: { x: 30, y: 30 }
    })
  ]
});
const SERVER_ERROR = new ApiError('Server error', 500);
const PLANTS_ERROR = 'No se pudieron cargar los datos de las plantas';
const ASSOCIATIONS_ERROR = 'No se pudieron cargar las asociaciones';

function renderLayout() {
  renderWithProviders(<LocationLayoutPage />, {
    path: PATH,
    route: ROUTE,
    initialToken: VALID_TEST_TOKEN
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedGetLocationLayout.mockResolvedValue({
    layout: buildLocationLayout({ placedBeds: [BED] }),
    etag: '"1"'
  });
  mockedGetPlants.mockResolvedValue(
    new Map([[PLANT_ID, buildPlantLayoutInfo({ id: PLANT_ID })]])
  );
  mockedGetRelations.mockResolvedValue([]);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('LocationLayoutView - data status', () => {
  it('shows the plants error and retries the read', async () => {
    const user = userEvent.setup();
    mockedGetPlants.mockRejectedValueOnce(SERVER_ERROR);

    renderLayout();

    const plantsErrorSection = (
      await screen.findByRole('heading', { name: PLANTS_ERROR })
    ).closest('section');
    expect(plantsErrorSection).not.toBeNull();
    await user.click(
      within(plantsErrorSection as HTMLElement).getByRole('button', {
        name: 'Reintentar'
      })
    );

    expect(
      await screen.findByRole('button', { name: /Tomate en 30, 30/ })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: PLANTS_ERROR })
    ).not.toBeInTheDocument();
  });

  it('reports a plants failure only once, not again as an associations failure', async () => {
    mockedGetPlants.mockRejectedValue(SERVER_ERROR);

    renderLayout();

    expect(
      await screen.findByRole('heading', { name: PLANTS_ERROR })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: ASSOCIATIONS_ERROR })
    ).not.toBeInTheDocument();
  });

  it('keeps the crops visible when the associations fail', async () => {
    mockedGetRelations.mockRejectedValue(SERVER_ERROR);

    renderLayout();

    expect(
      await screen.findByRole('heading', { name: ASSOCIATIONS_ERROR })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Tomate en 30, 30/ })
    ).toBeInTheDocument();
  });

  it('shows the spinner while the plants of the crops are loading', async () => {
    mockedGetPlants.mockReturnValue(new Promise(() => {}));

    renderLayout();

    expect(
      await screen.findByText(
        'Cargando cultivos y asociaciones...',
        {},
        { timeout: 2000 }
      )
    ).toBeInTheDocument();
  });

  it('shows the standard plan north when the location has no north angle', async () => {
    mockedGetLocationLayout.mockResolvedValue({
      layout: buildLocationLayoutWithoutNorth({ placedBeds: [BED] }),
      etag: '"1"'
    });
    const user = userEvent.setup();

    renderLayout();
    await user.click(await screen.findByRole('button', { name: 'Capas' }));
    await user.click(
      screen.getByRole('switch', { name: 'Orientación cardinal' })
    );

    expect(
      await screen.findByText('Norte estándar del plano (0°)')
    ).toBeInTheDocument();
  });
});
