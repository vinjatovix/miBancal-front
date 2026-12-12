import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import WeatherPanel from '../../../../../../src/pages/locations/LocationLayoutPage/components/weather/WeatherPanel';
import type { UseWeatherViewStateReturn } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/useWeatherViewState';
import {
  getWeatherForecast,
  getWeatherHistory
} from '../../../../../../src/services/weather.service';
import {
  buildWeatherForecast,
  buildWeatherHistory
} from '../../../../../fixtures/weather/buildWeather';
import { createTestQueryClient } from '../../../../../test-utils/createTestQueryClient';
import { expectNoAxeViolations } from '../../../../../test-utils/axe';

vi.mock('../../../../../../src/services/weather.service', () => ({
  getWeatherForecast: vi.fn(),
  getWeatherHistory: vi.fn()
}));

const COORDINATES = { latitude: 40.4168, longitude: -3.7038 };

function buildViewState(
  overrides: Partial<UseWeatherViewStateReturn> = {}
): UseWeatherViewStateReturn {
  return {
    activeTab: 'clima',
    setActiveTab: vi.fn(),
    subview: 'forecast',
    setSubview: vi.fn(),
    forecastDays: 7,
    setForecastDays: vi.fn(),
    displayMode: 'table',
    setDisplayMode: vi.fn(),
    historyRange: { from: '2026-10-01', to: '2026-10-05' },
    setHistoryRange: vi.fn(),
    ...overrides
  };
}

function renderPanel(viewState: UseWeatherViewStateReturn) {
  const queryClient = createTestQueryClient();
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <WeatherPanel coordinates={COORDINATES} active viewState={viewState} />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getWeatherForecast).mockResolvedValue(buildWeatherForecast());
  vi.mocked(getWeatherHistory).mockResolvedValue(buildWeatherHistory());
});

describe('WeatherPanel accesibilidad', () => {
  it('no tiene violaciones axe en la previsión', async () => {
    const { container } = renderPanel(buildViewState());

    await screen.findByRole('table', { name: /clima por día/i });
    await expect(expectNoAxeViolations(container)).resolves.toBeUndefined();
  });

  it('no tiene violaciones axe en el histórico', async () => {
    const { container } = renderPanel(buildViewState({ subview: 'history' }));

    await screen.findByRole('table', { name: /clima por día/i });
    await expect(expectNoAxeViolations(container)).resolves.toBeUndefined();
  });
});
