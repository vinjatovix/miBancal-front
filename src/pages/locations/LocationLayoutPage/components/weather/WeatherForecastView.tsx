import type { JSX } from 'react';

import { t } from '../../../../../i18n/core/t';
import { ErrorResponse } from '../../../../../shared/components/ErrorResponse/ErrorResponse';
import { Loader } from '../../../../../shared/components/Loader/Loader';
import Select from '../../../../../shared/components/Select/Select';
import {
  applicableVariables,
  type WeatherCoordinates,
  type WeatherForecastResponse,
  type WeatherVariable
} from '../../../../../types/Weather/Weather';
import { DEFAULT_WEATHER_VARIABLES } from '../../hooks/useWeatherVariableSelection';
import type { WeatherDisplayMode } from '../../hooks/useWeatherViewState';
import { useWeatherErrorToast } from '../../hooks/useWeatherErrorToast';
import { useWeatherForecast } from '../../hooks/useWeatherForecast';
import WeatherDayChart from './WeatherDayChart';
import WeatherDayTable from './WeatherDayTable';
import WeatherSegmentedControl from './WeatherSegmentedControl';
import WeatherStaleNotice from './WeatherStaleNotice';
import WeatherVariableSelector from './WeatherVariableSelector';
import WeatherZoneNote from './WeatherZoneNote';
import { chartableVariablesFor } from './weatherAgronomicSeries';
import { formatDateTime } from './weatherFormat';

import './weatherView.css';

export interface WeatherForecastViewProps {
  readonly coordinates: WeatherCoordinates;
  readonly active: boolean;
  readonly days: number;
  readonly onDaysChange: (days: number) => void;
  readonly displayMode: WeatherDisplayMode;
  readonly onDisplayModeChange: (mode: WeatherDisplayMode) => void;
  readonly selectedVariables?: readonly WeatherVariable[];
  readonly onToggleVariable?: (variable: WeatherVariable) => void;
  readonly onClearVariables?: () => void;
  readonly onResetDefaultVariables?: () => void;
}

const HORIZON_OPTIONS = [3, 7, 10, 14, 16] as const;

function ForecastData({
  data,
  displayMode,
  activeVariables
}: {
  readonly data: WeatherForecastResponse;
  readonly displayMode: WeatherDisplayMode;
  readonly activeVariables: readonly WeatherVariable[];
}): JSX.Element {
  if (data.days.length === 0) {
    return <p className="weather-view__empty">{t('weather.forecast.empty')}</p>;
  }
  return (
    <div className="weather-view__data">
      {data.cache.stale ? (
        <WeatherStaleNotice generatedAt={data.cache.generatedAt} />
      ) : (
        <p className="weather-view__updated">
          {t('weather.forecast.updated_at', {
            date: formatDateTime(data.cache.generatedAt)
          })}
        </p>
      )}
      {displayMode === 'chart' ? (
        <>
          <WeatherDayChart days={data.days} seriesVariables={activeVariables} />
          <WeatherDayTable
            days={data.days}
            activeVariables={activeVariables}
            visuallyHidden
          />
        </>
      ) : (
        <WeatherDayTable days={data.days} activeVariables={activeVariables} />
      )}
      <WeatherZoneNote />
    </div>
  );
}

function ForecastBody({
  query,
  displayMode,
  activeVariables
}: {
  readonly query: ReturnType<typeof useWeatherForecast>;
  readonly displayMode: WeatherDisplayMode;
  readonly activeVariables: readonly WeatherVariable[];
}): JSX.Element {
  if (query.isLoading) {
    return <Loader labelKey="weather.forecast.loading" />;
  }
  if (query.isError && !query.data) {
    return (
      <ErrorResponse error={query.error} onRetry={() => void query.refetch()} />
    );
  }
  if (!query.data) {
    return <p className="weather-view__empty">{t('weather.forecast.empty')}</p>;
  }
  return (
    <ForecastData
      data={query.data}
      displayMode={displayMode}
      activeVariables={activeVariables}
    />
  );
}

export default function WeatherForecastView({
  coordinates,
  active,
  days,
  onDaysChange,
  displayMode,
  onDisplayModeChange,
  selectedVariables,
  onToggleVariable,
  onClearVariables,
  onResetDefaultVariables
}: WeatherForecastViewProps): JSX.Element {
  const effectiveSelected = selectedVariables ?? DEFAULT_WEATHER_VARIABLES;
  const isChart = displayMode === 'chart';
  const activeVariables = isChart
    ? chartableVariablesFor('forecast')
    : applicableVariables('forecast').filter((variable) =>
        effectiveSelected.includes(variable)
      );

  const query = useWeatherForecast({
    coordinates,
    days,
    active,
    variables: activeVariables
  });

  useWeatherErrorToast({
    isError: query.isError,
    error: query.error,
    hasData: Boolean(query.data),
    fallbackKey: 'weather.error.forecast'
  });

  return (
    <section className="weather-view" aria-label={t('weather.forecast.title')}>
      <div className="weather-view__controls">
        <div className="weather-view__field">
          <label htmlFor="weather-horizon" className="weather-view__label">
            {t('weather.forecast.horizon_label')}
          </label>
          <Select
            id="weather-horizon"
            selectSize="sm"
            value={days}
            onChange={(event) => onDaysChange(Number(event.target.value))}
            options={HORIZON_OPTIONS.map((value) => ({
              value,
              label: t('weather.forecast.horizon_option', { days: value })
            }))}
          />
        </div>
        <WeatherSegmentedControl
          groupLabel={t('weather.view.group')}
          value={displayMode}
          onChange={onDisplayModeChange}
          options={[
            { value: 'table', label: t('weather.view.table') },
            { value: 'chart', label: t('weather.view.chart') }
          ]}
        />
      </div>
      {!isChart && (
        <WeatherVariableSelector
          endpoint="forecast"
          selectedVariables={effectiveSelected}
          onToggle={onToggleVariable ?? (() => {})}
          onClear={onClearVariables}
          onResetDefault={onResetDefaultVariables}
        />
      )}
      <ForecastBody
        query={query}
        displayMode={displayMode}
        activeVariables={activeVariables}
      />
    </section>
  );
}
