import type { JSX } from 'react';

import type {
  WeatherForecastDay,
  WeatherHistoryDay
} from '../../../../../types/Weather/Weather';
import {
  type AgronomicSeries,
  COL,
  MARGIN_LEFT,
  MARGIN_TOP,
  PLOT_HEIGHT,
  precipToY,
  tempToY,
  ticksFor,
  type ChartScale
} from './weatherAgronomicSeries';
import {
  formatAxisDate,
  formatAxisNumber,
  formatTemperature
} from './weatherFormat';

export interface SeriesVisibility {
  readonly temperature: boolean;
  readonly precipitation: boolean;
}

export function Gridlines({
  plotWidth
}: {
  readonly plotWidth: number;
}): JSX.Element {
  return (
    <g>
      {ticksFor(0, PLOT_HEIGHT).map((tick, index) => {
        const y = MARGIN_TOP + (PLOT_HEIGHT * index) / 4;
        return (
          <line
            key={tick}
            className="weather-day-chart__grid"
            x1={MARGIN_LEFT}
            x2={MARGIN_LEFT + plotWidth}
            y1={y}
            y2={y}
          />
        );
      })}
    </g>
  );
}

export function TempAxis({
  scale
}: {
  readonly scale: ChartScale;
}): JSX.Element {
  return (
    <g>
      {ticksFor(scale.min, scale.span).map((value) => (
        <text
          key={value}
          className="weather-day-chart__axis weather-day-chart__axis--temp"
          x={MARGIN_LEFT - 8}
          y={tempToY(value, scale) + 3}
          textAnchor="end"
        >
          {formatAxisNumber(value)}
        </text>
      ))}
    </g>
  );
}

export function PrecipAxis({
  peak,
  x
}: {
  readonly peak: number;
  readonly x: number;
}): JSX.Element {
  return (
    <g>
      {ticksFor(0, peak || 1).map((value) => (
        <text
          key={value}
          className="weather-day-chart__axis weather-day-chart__axis--precip"
          x={x}
          y={precipToY(value, peak) + 3}
          textAnchor="start"
        >
          {formatAxisNumber(value)}
        </text>
      ))}
    </g>
  );
}

export function AgronomicSeriesPlot({
  series,
  axisX
}: {
  readonly series: AgronomicSeries;
  readonly axisX: number;
}): JSX.Element {
  return (
    <g
      className={`weather-day-chart__series weather-day-chart__series--${series.id}`}
      data-series={series.id}
    >
      {ticksFor(series.scale.min, series.scale.span).map((value) => (
        <text
          key={value}
          className="weather-day-chart__axis weather-day-chart__axis--agronomic"
          x={axisX}
          y={tempToY(value, series.scale) + 3}
          textAnchor="start"
        >
          {formatAxisNumber(value)}
        </text>
      ))}
      <path className="weather-day-chart__agronomic-line" d={series.path} />
      {series.coords.map((coord) => (
        <circle
          key={coord.x}
          className="weather-day-chart__agronomic-dot"
          cx={coord.x}
          cy={coord.y}
          r={3.5}
        />
      ))}
    </g>
  );
}

function TemperatureMark({
  day,
  x,
  scale
}: {
  readonly day: WeatherForecastDay | WeatherHistoryDay;
  readonly x: number;
  readonly scale: ChartScale;
}): JSX.Element | null {
  const { min, max, mean } = day.temperature;
  const top = typeof max === 'number' ? max : (mean ?? min);
  const bottom = typeof min === 'number' ? min : (mean ?? max);
  if (typeof top !== 'number' || typeof bottom !== 'number') return null;
  const label = formatTemperature(mean ?? max ?? min);
  return (
    <g>
      <line
        className="weather-day-chart__temp-range"
        x1={x}
        x2={x}
        y1={tempToY(top, scale)}
        y2={tempToY(bottom, scale)}
      />
      {typeof mean === 'number' && (
        <circle
          className="weather-day-chart__temp-dot"
          cx={x}
          cy={tempToY(mean, scale)}
          r={3.5}
        />
      )}
      {label !== null && (
        <text
          className="weather-day-chart__value"
          x={x}
          y={tempToY(top, scale)}
          textAnchor="middle"
        >
          {label}
        </text>
      )}
    </g>
  );
}

export function PlotColumns({
  days,
  scale,
  peak,
  visibility
}: {
  readonly days: readonly (WeatherForecastDay | WeatherHistoryDay)[];
  readonly scale: ChartScale;
  readonly peak: number;
  readonly visibility: SeriesVisibility;
}): JSX.Element {
  return (
    <g>
      {days.map((day, index) => {
        const x = MARGIN_LEFT + COL * index + COL / 2;
        const precipitation = day.precipitation ?? 0;
        const barY = precipToY(precipitation, peak);
        return (
          <g key={day.date}>
            {visibility.precipitation && (
              <rect
                className="weather-day-chart__precip-bar"
                x={x - 9}
                y={barY}
                width={18}
                height={MARGIN_TOP + PLOT_HEIGHT - barY}
                rx={2}
              />
            )}
            {visibility.temperature && (
              <TemperatureMark day={day} x={x} scale={scale} />
            )}
            <text
              className="weather-day-chart__axis"
              x={x}
              y={MARGIN_TOP + PLOT_HEIGHT + 20}
              textAnchor="middle"
            >
              {formatAxisDate(day.date)}
            </text>
          </g>
        );
      })}
    </g>
  );
}

export function LegendToggle({
  label,
  variant,
  pressed,
  onToggle
}: {
  readonly label: string;
  readonly variant: string;
  readonly pressed: boolean;
  readonly onToggle: () => void;
}): JSX.Element {
  return (
    <button
      type="button"
      className={`weather-day-chart__legend-item weather-day-chart__series--${variant}`}
      aria-pressed={pressed}
      onClick={onToggle}
    >
      <span
        className={`weather-day-chart__swatch weather-day-chart__swatch--${variant}${
          pressed ? '' : ' is-off'
        }`}
      />
      {label}
    </button>
  );
}
