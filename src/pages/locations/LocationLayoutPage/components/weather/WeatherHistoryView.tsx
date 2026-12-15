import { useState, type JSX } from 'react';

import { t } from '../../../../../i18n/core/t';
import { ErrorResponse } from '../../../../../shared/components/ErrorResponse/ErrorResponse';
import { Loader } from '../../../../../shared/components/Loader/Loader';
import {
  todayCivilDate,
  validateHistoryRange
} from '../../../../../services/weatherQuery';
import {
  applicableVariables,
  type WeatherCoordinates,
  type WeatherHistoryRange,
  type WeatherHistoryResponse,
  type WeatherUncoveredRange,
  type WeatherVariable
} from '../../../../../types/Weather/Weather';
import { DEFAULT_WEATHER_VARIABLES } from '../../hooks/useWeatherVariableSelection';
import type { WeatherDisplayMode } from '../../hooks/useWeatherViewState';
import { useWeatherErrorToast } from '../../hooks/useWeatherErrorToast';
import { useWeatherHistory } from '../../hooks/useWeatherHistory';
import WeatherDayChart from './WeatherDayChart';
import WeatherDayTable from './WeatherDayTable';
import WeatherSegmentedControl from './WeatherSegmentedControl';
import WeatherVariableSelector from './WeatherVariableSelector';
import WeatherZoneNote from './WeatherZoneNote';
import { chartableVariablesFor } from './weatherAgronomicSeries';
import { formatCivilDate } from '../../../../../shared/utils/formatCivilDate';

import './weatherView.css';

export interface WeatherHistoryViewProps {
  readonly coordinates: WeatherCoordinates;
  readonly active: boolean;
  readonly range: WeatherHistoryRange;
  readonly onRangeChange: (range: WeatherHistoryRange) => void;
  readonly displayMode: WeatherDisplayMode;
  readonly onDisplayModeChange: (mode: WeatherDisplayMode) => void;
  readonly selectedVariables?: readonly WeatherVariable[];
  readonly onToggleVariable?: (variable: WeatherVariable) => void;
  readonly onClearVariables?: () => void;
  readonly onResetDefaultVariables?: () => void;
}

function UncoveredList({
  ranges
}: {
  readonly ranges: readonly WeatherUncoveredRange[];
}): JSX.Element {
  return (
    <ul className="weather-view__uncovered">
      {ranges.map((range) => (
        <li key={`${range.from}-${range.to}`}>
          {t('weather.history.no_data_range', {
            from: formatCivilDate(range.from),
            to: formatCivilDate(range.to)
          })}
        </li>
      ))}
    </ul>
  );
}

function HistoryData({
  data,
  displayMode,
  activeVariables
}: {
  readonly data: WeatherHistoryResponse;
  readonly displayMode: WeatherDisplayMode;
  readonly activeVariables: readonly WeatherVariable[];
}): JSX.Element {
  if (data.days.length === 0 && data.uncovered.length === 0) {
    return <p className="weather-view__empty">{t('weather.history.empty')}</p>;
  }
  return (
    <div className="weather-view__data">
      {data.days.length > 0 &&
        (displayMode === 'chart' ? (
          <>
            <WeatherDayChart
              days={data.days}
              seriesVariables={activeVariables}
            />
            <WeatherDayTable
              days={data.days}
              activeVariables={activeVariables}
              visuallyHidden
            />
          </>
        ) : (
          <WeatherDayTable days={data.days} activeVariables={activeVariables} />
        ))}
      {data.uncovered.length > 0 && <UncoveredList ranges={data.uncovered} />}
      <WeatherZoneNote />
    </div>
  );
}

function HistoryBody({
  query,
  displayMode,
  activeVariables
}: {
  readonly query: ReturnType<typeof useWeatherHistory>;
  readonly displayMode: WeatherDisplayMode;
  readonly activeVariables: readonly WeatherVariable[];
}): JSX.Element | null {
  if (query.isLoading) {
    return <Loader labelKey="weather.history.loading" />;
  }
  if (query.isError && !query.data) {
    return (
      <ErrorResponse error={query.error} onRetry={() => void query.refetch()} />
    );
  }
  if (!query.data) {
    return null;
  }
  return (
    <HistoryData
      data={query.data}
      displayMode={displayMode}
      activeVariables={activeVariables}
    />
  );
}

export default function WeatherHistoryView({
  coordinates,
  active,
  range,
  onRangeChange,
  displayMode,
  onDisplayModeChange,
  selectedVariables,
  onToggleVariable,
  onClearVariables,
  onResetDefaultVariables
}: WeatherHistoryViewProps): JSX.Element {
  const [draft, setDraft] = useState<WeatherHistoryRange>(range);
  const validation = validateHistoryRange(draft);

  const effectiveSelected = selectedVariables ?? DEFAULT_WEATHER_VARIABLES;
  const isChart = displayMode === 'chart';
  const activeVariables = isChart
    ? chartableVariablesFor('history')
    : applicableVariables('history').filter((variable) =>
        effectiveSelected.includes(variable)
      );

  const query = useWeatherHistory({
    coordinates,
    range,
    active,
    variables: activeVariables
  });

  useWeatherErrorToast({
    isError: query.isError,
    error: query.error,
    hasData: Boolean(query.data),
    fallbackKey: 'weather.error.history'
  });

  const updateDraft = (next: WeatherHistoryRange): void => {
    setDraft(next);
    if (validateHistoryRange(next).valid) {
      onRangeChange(next);
    }
  };

  return (
    <section className="weather-view" aria-label={t('weather.history.title')}>
      <div className="weather-view__controls">
        <div className="weather-view__range">
          <div className="weather-view__field">
            <label
              htmlFor="weather-history-from"
              className="weather-view__label"
            >
              {t('weather.history.from_label')}
            </label>
            <input
              id="weather-history-from"
              className="weather-view__date"
              type="date"
              value={draft.from}
              max={todayCivilDate()}
              onChange={(event) =>
                updateDraft({ ...draft, from: event.target.value })
              }
            />
          </div>
          <div className="weather-view__field">
            <label htmlFor="weather-history-to" className="weather-view__label">
              {t('weather.history.to_label')}
            </label>
            <input
              id="weather-history-to"
              className="weather-view__date"
              type="date"
              value={draft.to}
              max={todayCivilDate()}
              onChange={(event) =>
                updateDraft({ ...draft, to: event.target.value })
              }
            />
          </div>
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
      {!validation.valid && validation.messageKey && (
        <p className="weather-view__alert" role="alert">
          {t(validation.messageKey, validation.params)}
        </p>
      )}
      {!isChart && (
        <WeatherVariableSelector
          endpoint="history"
          selectedVariables={effectiveSelected}
          onToggle={onToggleVariable ?? (() => {})}
          onClear={onClearVariables}
          onResetDefault={onResetDefaultVariables}
        />
      )}
      <HistoryBody
        query={query}
        displayMode={displayMode}
        activeVariables={activeVariables}
      />
    </section>
  );
}
