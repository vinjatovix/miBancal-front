import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import LocationLayoutPage from '../../../../src/pages/locations/LocationLayoutPage/LocationLayoutPage';
import {
  getLocationForEdit,
  getLocationLayout
} from '../../../../src/services/locations.service';
import { getWeatherForecast } from '../../../../src/services/weather.service';
import { buildLocation } from '../../../fixtures/locations/buildLocation';
import { buildLocationLayout } from '../../../fixtures/locations/buildLocationLayout';
import { buildWeatherForecast } from '../../../fixtures/weather/buildWeather';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { VALID_TEST_TOKEN } from '../../../fixtures/auth/authFixtures';

vi.mock('../../../../src/services/locations.service', () => ({
  getLocationLayout: vi.fn(),
  getLocationForEdit: vi.fn(),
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

vi.mock('../../../../src/services/plantInstances.service', () => ({
  getPlantInstancesByBed: vi.fn().mockResolvedValue({ data: [], etag: '"e"' })
}));

vi.mock('../../../../src/services/plantRelations.service', () => ({
  getPlantRelations: vi.fn().mockResolvedValue({
    data: [],
    pagination: { page: 1, limit: 100, totalPages: 1, totalItems: 0 }
  })
}));

vi.mock('../../../../src/services/weather.service', () => ({
  getWeatherForecast: vi.fn(),
  getWeatherHistory: vi.fn()
}));

const PATH = '/locations/:id/layout';
const ROUTE = '/locations/loc-1/layout';

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getLocationLayout).mockResolvedValue({
    layout: buildLocationLayout(),
    etag: '"1"'
  });
  vi.mocked(getLocationForEdit).mockResolvedValue({
    location: buildLocation({
      id: 'loc-1',
      latitude: 40.4168,
      longitude: -3.7038
    }),
    etag: '"1"'
  });
  vi.mocked(getWeatherForecast).mockResolvedValue(buildWeatherForecast());
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('LocationLayoutView - pestaña Clima', () => {
  it('integra la pestaña Clima con textos traducidos y la previsión', async () => {
    const user = userEvent.setup();
    renderWithProviders(<LocationLayoutPage />, {
      path: PATH,
      route: ROUTE,
      initialToken: VALID_TEST_TOKEN
    });

    const climaTab = await screen.findByRole('tab', { name: /clima/i });
    await user.click(climaTab);

    expect(
      await screen.findByRole('table', { name: /clima por día/i })
    ).toBeInTheDocument();

    expect(screen.getByText('Horizonte')).toBeInTheDocument();
    expect(
      screen.getByRole('columnheader', { name: 'Fecha' })
    ).toBeInTheDocument();
    expect(screen.queryByText(/weather\./)).not.toBeInTheDocument();

    await waitFor(() => {
      expect(getWeatherForecast).toHaveBeenCalledWith({
        latitude: 40.4168,
        longitude: -3.7038,
        days: 7,
        variables: ['et0', 'relativeHumidity', 'wind']
      });
    });
  });

  it('ofrece opciones de horizonte legibles en el selector', async () => {
    const user = userEvent.setup();
    renderWithProviders(<LocationLayoutPage />, {
      path: PATH,
      route: ROUTE,
      initialToken: VALID_TEST_TOKEN
    });

    const climaTab = await screen.findByRole('tab', { name: /clima/i });
    await user.click(climaTab);

    const horizon = await screen.findByRole('combobox', { name: /horizonte/i });
    expect(
      within(horizon).getByRole('option', { name: '7 días' })
    ).toBeInTheDocument();
  });
});
