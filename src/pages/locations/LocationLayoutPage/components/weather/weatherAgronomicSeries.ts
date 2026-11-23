import {
  applicableVariables,
  WEATHER_VARIABLES,
  type WeatherEndpoint,
  type WeatherForecastDay,
  type WeatherHistoryDay,
  type WeatherVariable
} from '../../../../../types/Weather/Weather';
import {
  getWeatherVariableMeta,
  type WeatherVariableMeta
} from './weatherVariables';

export const COL = 56;
export const MARGIN_LEFT = 44;
export const AXIS_OFFSET = 8;
export const AXIS_GAP = 40;
export const MARGIN_TOP = 28;
export const MARGIN_BOTTOM = 30;
export const PLOT_HEIGHT = 130;
export const TICK_COUNT = 4;

export interface ChartScale {
  readonly min: number;
  readonly span: number;
}

export function tempToY(value: number, scale: ChartScale): number {
  return MARGIN_TOP + (1 - (value - scale.min) / scale.span) * PLOT_HEIGHT;
}

export function precipToY(value: number, peak: number): number {
  return MARGIN_TOP + (1 - (peak > 0 ? value / peak : 0)) * PLOT_HEIGHT;
}

export function ticksFor(min: number, span: number): number[] {
  return Array.from(
    { length: TICK_COUNT + 1 },
    (_, index) => min + (span * index) / TICK_COUNT
  );
}

export function getChartableActiveVariables(
  activeVariables?: readonly WeatherVariable[]
): readonly WeatherVariableMeta[] {
  if (!activeVariables || activeVariables.length === 0) {
    return [];
  }
  return WEATHER_VARIABLES.filter((v) => activeVariables.includes(v))
    .map(getWeatherVariableMeta)
    .filter((meta) => meta.chartable && typeof meta.chartValue === 'function');
}

export function chartableVariablesFor(
  endpoint: WeatherEndpoint
): readonly WeatherVariable[] {
  return getChartableActiveVariables(applicableVariables(endpoint)).map(
    (meta) => meta.id
  );
}

export function extractAgronomicPoints(
  days: readonly (WeatherForecastDay | WeatherHistoryDay)[],
  meta: WeatherVariableMeta
): readonly { readonly index: number; readonly value: number }[] {
  const { chartValue } = meta;
  if (!chartValue) {
    return [];
  }
  const points: { index: number; value: number }[] = [];
  days.forEach((day, index) => {
    const value = chartValue(day);
    if (typeof value === 'number') {
      points.push({ index, value });
    }
  });
  return points;
}

export function buildAgronomicScale(values: readonly number[]): ChartScale {
  if (values.length === 0) {
    return { min: 0, span: 1 };
  }
  const min = Math.min(...values);
  const max = Math.max(...values);
  return { min, span: max - min || 1 };
}

export function agronomicToY(
  value: number,
  scale: ChartScale,
  plotHeight: number,
  marginTop: number
): number {
  return marginTop + (1 - (value - scale.min) / scale.span) * plotHeight;
}

export interface AgronomicSeries {
  readonly id: WeatherVariable;
  readonly scale: ChartScale;
  readonly coords: readonly { readonly x: number; readonly y: number }[];
  readonly path: string;
}

export function buildAgronomicSeries(
  days: readonly (WeatherForecastDay | WeatherHistoryDay)[],
  meta: WeatherVariableMeta
): AgronomicSeries {
  const points = extractAgronomicPoints(days, meta);
  const scale = buildAgronomicScale(points.map((point) => point.value));
  const coords = points.map((point) => ({
    x: MARGIN_LEFT + COL * point.index + COL / 2,
    y: agronomicToY(point.value, scale, PLOT_HEIGHT, MARGIN_TOP)
  }));
  return { id: meta.id, scale, coords, path: buildLinePath(coords) };
}

export function rightAxisX(plotWidth: number, slot: number): number {
  return MARGIN_LEFT + plotWidth + AXIS_OFFSET + AXIS_GAP * slot;
}

export function rightMargin(rightAxisCount: number): number {
  return AXIS_OFFSET + AXIS_GAP * Math.max(rightAxisCount, 1);
}

export function buildLinePath(
  points: readonly { readonly x: number; readonly y: number }[]
): string {
  if (points.length === 0) {
    return '';
  }
  return points.reduce(
    (acc, pt, index) =>
      index === 0 ? `M ${pt.x} ${pt.y}` : `${acc} L ${pt.x} ${pt.y}`,
    ''
  );
}
