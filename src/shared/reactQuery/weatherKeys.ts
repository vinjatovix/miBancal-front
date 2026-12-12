import {
  WEATHER_VARIABLES,
  type WeatherVariable
} from '../../types/Weather/Weather';

function normalizeCoordinate(value: number): number {
  return Number(value.toFixed(4));
}

function normalizeVariables(
  variables?: readonly WeatherVariable[]
): string | null {
  if (!variables || variables.length === 0) {
    return null;
  }
  const ordered = WEATHER_VARIABLES.filter((v) => variables.includes(v));
  return ordered.length > 0 ? ordered.join(',') : null;
}

export const weatherKeys = {
  all: ['weather'] as const,
  forecast: (
    latitude: number,
    longitude: number,
    days?: number,
    variables?: readonly WeatherVariable[]
  ) =>
    [
      ...weatherKeys.all,
      'forecast',
      normalizeCoordinate(latitude),
      normalizeCoordinate(longitude),
      days ?? null,
      normalizeVariables(variables)
    ] as const,
  history: (
    latitude: number,
    longitude: number,
    from: string,
    to: string,
    variables?: readonly WeatherVariable[]
  ) =>
    [
      ...weatherKeys.all,
      'history',
      normalizeCoordinate(latitude),
      normalizeCoordinate(longitude),
      from,
      to,
      normalizeVariables(variables)
    ] as const
};
