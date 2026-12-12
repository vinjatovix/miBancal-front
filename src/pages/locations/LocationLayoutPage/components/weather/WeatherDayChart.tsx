import { useState, type JSX } from 'react';

import { t } from '../../../../../i18n/core/t';
import type {
  WeatherForecastDay,
  WeatherHistoryDay,
  WeatherVariable
} from '../../../../../types/Weather/Weather';
import {
  buildAgronomicSeries,
  COL,
  getChartableActiveVariables,
  MARGIN_BOTTOM,
  MARGIN_LEFT,
  MARGIN_TOP,
  PLOT_HEIGHT,
  rightAxisX,
  rightMargin,
  type ChartScale
} from './weatherAgronomicSeries';
import {
  AgronomicSeriesPlot,
  Gridlines,
  LegendToggle,
  PlotColumns,
  PrecipAxis,
  TempAxis,
  type SeriesVisibility
} from './weatherDayChartPlot';
import { formatVariableHeader } from './weatherVariables';

import './weatherDayChart.css';

export interface WeatherDayChartProps {
  readonly days: readonly (WeatherForecastDay | WeatherHistoryDay)[];
  readonly seriesVariables?: readonly WeatherVariable[];
}

function temperatureValues(
  days: readonly (WeatherForecastDay | WeatherHistoryDay)[]
): number[] {
  return days.flatMap((day) =>
    [day.temperature.min, day.temperature.max, day.temperature.mean].filter(
      (value): value is number => typeof value === 'number'
    )
  );
}

function buildScale(values: number[]): ChartScale {
  if (values.length === 0) return { min: 0, span: 1 };
  const min = Math.min(...values);
  const max = Math.max(...values);
  return { min, span: max - min || 1 };
}

export default function WeatherDayChart({
  days,
  seriesVariables
}: WeatherDayChartProps): JSX.Element {
  const [visibility, setVisibility] = useState<SeriesVisibility>({
    temperature: true,
    precipitation: true
  });
  const [selectedSeries, setSelectedSeries] = useState<
    readonly WeatherVariable[]
  >([]);

  const chartableMetas = getChartableActiveVariables(seriesVariables);
  const agronomicSeries = chartableMetas
    .filter((meta) => selectedSeries.includes(meta.id))
    .map((meta) => buildAgronomicSeries(days, meta));

  const scale = buildScale(temperatureValues(days));
  const peak = days.reduce(
    (max, day) => Math.max(max, day.precipitation ?? 0),
    0
  );
  const firstAgronomicSlot = visibility.precipitation ? 1 : 0;
  const plotWidth = Math.max(days.length * COL, COL);
  const width =
    MARGIN_LEFT +
    plotWidth +
    rightMargin(firstAgronomicSlot + agronomicSeries.length);
  const height = MARGIN_TOP + PLOT_HEIGHT + MARGIN_BOTTOM;

  const toggle = (key: keyof SeriesVisibility): void =>
    setVisibility((current) => ({ ...current, [key]: !current[key] }));

  const toggleSeries = (variable: WeatherVariable): void =>
    setSelectedSeries((current) =>
      current.includes(variable)
        ? current.filter((id) => id !== variable)
        : [...current, variable]
    );

  return (
    <figure className="weather-day-chart">
      <fieldset
        className="weather-day-chart__legend"
        aria-label={t('weather.chart.legend_label')}
      >
        <LegendToggle
          label={t('weather.chart.temperature_series')}
          variant="temp"
          pressed={visibility.temperature}
          onToggle={() => toggle('temperature')}
        />
        <LegendToggle
          label={t('weather.chart.precipitation_series')}
          variant="precip"
          pressed={visibility.precipitation}
          onToggle={() => toggle('precipitation')}
        />
        {chartableMetas.map((meta) => (
          <LegendToggle
            key={meta.id}
            label={formatVariableHeader(meta)}
            variant={meta.id}
            pressed={selectedSeries.includes(meta.id)}
            onToggle={() => toggleSeries(meta.id)}
          />
        ))}
      </fieldset>
      <div className="weather-day-chart__canvas">
        <svg
          className="weather-day-chart__svg"
          role="img"
          aria-label={t('weather.chart.label')}
          viewBox={`0 0 ${width} ${height}`}
          preserveAspectRatio="xMidYMid meet"
        >
          <Gridlines plotWidth={plotWidth} />
          {visibility.temperature && <TempAxis scale={scale} />}
          {visibility.precipitation && (
            <PrecipAxis peak={peak} x={rightAxisX(plotWidth, 0)} />
          )}
          <PlotColumns
            days={days}
            scale={scale}
            peak={peak}
            visibility={visibility}
          />
          {agronomicSeries.map((series, index) => (
            <AgronomicSeriesPlot
              key={series.id}
              series={series}
              axisX={rightAxisX(plotWidth, firstAgronomicSlot + index)}
            />
          ))}
        </svg>
      </div>
    </figure>
  );
}
