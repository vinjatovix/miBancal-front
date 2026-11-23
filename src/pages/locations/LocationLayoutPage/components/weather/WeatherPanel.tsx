import type { JSX } from 'react';

import { t } from '../../../../../i18n/core/t';
import type { WeatherCoordinates } from '../../../../../types/Weather/Weather';
import { useWeatherVariableSelection } from '../../hooks/useWeatherVariableSelection';
import type { UseWeatherViewStateReturn } from '../../hooks/useWeatherViewState';
import WeatherForecastView from './WeatherForecastView';
import WeatherHistoryView from './WeatherHistoryView';
import WeatherMissingCoordinates from './WeatherMissingCoordinates';
import WeatherSegmentedControl from './WeatherSegmentedControl';

import './weatherPanel.css';

export interface WeatherPanelProps {
  readonly coordinates: WeatherCoordinates | null;
  readonly active: boolean;
  readonly viewState: UseWeatherViewStateReturn;
  readonly locationId?: string;
}

export default function WeatherPanel({
  coordinates,
  active,
  viewState,
  locationId
}: WeatherPanelProps): JSX.Element {
  const { selectedVariables, toggleVariable, clearVariables, resetToDefault } =
    useWeatherVariableSelection(locationId);

  if (coordinates === null) {
    return (
      <div className="weather-panel">
        <WeatherMissingCoordinates />
      </div>
    );
  }

  const { subview } = viewState;

  return (
    <div className="weather-panel">
      <WeatherSegmentedControl
        groupLabel={t('weather.subviews.group')}
        value={subview}
        onChange={viewState.setSubview}
        options={[
          { value: 'forecast', label: t('weather.subviews.forecast') },
          { value: 'history', label: t('weather.subviews.history') }
        ]}
      />
      {subview === 'forecast' ? (
        <WeatherForecastView
          coordinates={coordinates}
          active={active && subview === 'forecast'}
          days={viewState.forecastDays}
          onDaysChange={viewState.setForecastDays}
          displayMode={viewState.displayMode}
          onDisplayModeChange={viewState.setDisplayMode}
          selectedVariables={selectedVariables}
          onToggleVariable={toggleVariable}
          onClearVariables={clearVariables}
          onResetDefaultVariables={resetToDefault}
        />
      ) : (
        <WeatherHistoryView
          coordinates={coordinates}
          active={active && subview === 'history'}
          range={viewState.historyRange}
          onRangeChange={viewState.setHistoryRange}
          displayMode={viewState.displayMode}
          onDisplayModeChange={viewState.setDisplayMode}
          selectedVariables={selectedVariables}
          onToggleVariable={toggleVariable}
          onClearVariables={clearVariables}
          onResetDefaultVariables={resetToDefault}
        />
      )}
    </div>
  );
}
