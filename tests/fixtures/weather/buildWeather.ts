import type {
  WeatherForecastDay,
  WeatherForecastResponse,
  WeatherHistoryDay,
  WeatherHistoryResponse,
  WeatherMoon,
  WeatherPhotoperiod,
  WeatherSoilLayers,
  WeatherUncoveredRange,
  WeatherWind
} from '../../../src/types/Weather/Weather';

export function buildPointSoilLayers(): WeatherSoilLayers {
  return [
    { fromCm: 0, toCm: 0, mean: 14.2 },
    { fromCm: 6, toCm: 6, mean: 13.8 },
    { fromCm: 18, toCm: 18, mean: 12.9 },
    { fromCm: 54, toCm: 54, mean: 11.5 }
  ];
}

export function buildBandSoilLayers(): WeatherSoilLayers {
  return [
    { fromCm: 0, toCm: 7, mean: 0.24 },
    { fromCm: 7, toCm: 28, mean: 0.28 },
    { fromCm: 28, toCm: 100, mean: 0.31 },
    { fromCm: 100, toCm: 255, mean: 0.33 }
  ];
}

export function buildPhotoperiod(
  overrides: Partial<WeatherPhotoperiod> = {}
): WeatherPhotoperiod {
  return {
    daylightSeconds: 36000,
    sunshineSeconds: 28800,
    sunrise: '2026-11-20T07:45',
    sunset: '2026-11-20T17:45',
    ...overrides
  };
}

export function buildWind(overrides: Partial<WeatherWind> = {}): WeatherWind {
  return {
    speedMax: 18.5,
    gustsMax: 32.1,
    ...overrides
  };
}

export function buildMoon(overrides: Partial<WeatherMoon> = {}): WeatherMoon {
  return {
    phase: 0.38,
    moonrise: '2026-11-20T15:20',
    moonset: '2026-11-21T04:10',
    ...overrides
  };
}

export function buildForecastDay(
  overrides: Partial<WeatherForecastDay> = {}
): WeatherForecastDay {
  return {
    date: '2026-11-20',
    temperature: { min: 8.2, max: 17.4, mean: 12.8 },
    precipitation: 1.6,
    ...overrides
  };
}

export function buildAgronomicForecastDay(
  overrides: Partial<WeatherForecastDay> = {}
): WeatherForecastDay {
  return buildForecastDay({
    et0: 2.8,
    vpd: { max: 1.15 },
    soilTemperature: buildPointSoilLayers(),
    soilMoisture: buildBandSoilLayers(),
    photoperiod: buildPhotoperiod(),
    relativeHumidity: { min: 45, max: 82, mean: 63.5 },
    precipitationProbability: { min: 10, max: 70, mean: 40 },
    precipitationHours: 3.5,
    wind: buildWind(),
    solarRadiation: { shortwaveSum: 14.8 },
    weatherCode: 3,
    leafWetness: { probabilityMean: 22 },
    moon: buildMoon(),
    ...overrides
  });
}

export function buildWeatherForecast(
  overrides: Partial<WeatherForecastResponse> = {}
): WeatherForecastResponse {
  return {
    cell: 'ezjmgr',
    coordinates: { latitude: 40.4168, longitude: -3.7038 },
    source: 'open-meteo',
    cache: {
      stale: false,
      generatedAt: '2026-11-20T06:00:00.000Z',
      expiresAt: '2026-11-20T08:00:00.000Z'
    },
    days: [
      buildForecastDay({ date: '2026-11-20' }),
      buildForecastDay({ date: '2026-11-21', precipitation: 0 }),
      buildForecastDay({
        date: '2026-11-22',
        temperature: { max: 19.1 },
        precipitation: undefined
      })
    ],
    ...overrides
  };
}

export function buildStaleWeatherForecast(): WeatherForecastResponse {
  return buildWeatherForecast({
    cache: {
      stale: true,
      generatedAt: '2026-11-18T06:00:00.000Z',
      expiresAt: '2026-11-18T08:00:00.000Z'
    }
  });
}

export function buildHistoryDay(
  overrides: Partial<WeatherHistoryDay> = {}
): WeatherHistoryDay {
  return {
    date: '2026-10-01',
    temperature: { min: 11.5, max: 24.3, mean: 17.9 },
    precipitation: 0,
    ...overrides
  };
}

export function buildAgronomicHistoryDay(
  overrides: Partial<WeatherHistoryDay> = {}
): WeatherHistoryDay {
  return buildHistoryDay({
    et0: 3.4,
    vpd: { max: 1.42 },
    soilTemperature: buildBandSoilLayers(),
    soilMoisture: buildBandSoilLayers(),
    photoperiod: buildPhotoperiod({
      sunrise: '2026-10-01T06:50',
      sunset: '2026-10-01T18:30'
    }),
    relativeHumidity: { min: 38, max: 74, mean: 56 },
    precipitationHours: 0,
    wind: buildWind({ speedMax: 12.2, gustsMax: 20.4 }),
    solarRadiation: { shortwaveSum: 18.2 },
    weatherCode: 1,
    moon: buildMoon({ phase: 0.65 }),
    ...overrides
  });
}

export function buildWeatherHistory(
  overrides: Partial<WeatherHistoryResponse> = {}
): WeatherHistoryResponse {
  const uncovered: WeatherUncoveredRange[] = [
    { from: '2026-10-03', to: '2026-10-04' }
  ];
  return {
    cell: 'ezjmgr',
    coordinates: { latitude: 40.4168, longitude: -3.7038 },
    range: { from: '2026-10-01', to: '2026-10-05' },
    days: [
      buildHistoryDay({ date: '2026-10-01' }),
      buildHistoryDay({ date: '2026-10-02', temperature: { mean: 18.2 } }),
      buildHistoryDay({ date: '2026-10-05', precipitation: 4.1 })
    ],
    uncovered,
    ...overrides
  };
}
