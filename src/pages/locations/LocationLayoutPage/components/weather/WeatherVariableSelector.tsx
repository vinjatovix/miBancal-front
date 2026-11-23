import type { JSX } from 'react';

import { t } from '../../../../../i18n/core/t';
import {
  applicableVariables,
  type WeatherEndpoint,
  type WeatherVariable
} from '../../../../../types/Weather/Weather';
import { getWeatherVariableMeta } from './weatherVariables';

import './weatherVariableSelector.css';

export interface WeatherVariableSelectorProps {
  readonly endpoint: WeatherEndpoint;
  readonly selectedVariables: readonly WeatherVariable[];
  readonly onToggle: (variable: WeatherVariable) => void;
  readonly onClear?: () => void;
  readonly onResetDefault?: () => void;
}

export default function WeatherVariableSelector({
  endpoint,
  selectedVariables,
  onToggle,
  onClear,
  onResetDefault
}: WeatherVariableSelectorProps): JSX.Element {
  const applicable = applicableVariables(endpoint);

  return (
    <fieldset
      aria-label={t('weather.selector.group')}
      className="weather-variable-selector"
    >
      <div className="weather-variable-selector__toggles">
        {applicable.map((variable) => {
          const meta = getWeatherVariableMeta(variable);
          const isChecked = selectedVariables.includes(variable);

          return (
            <label
              key={variable}
              className={`weather-variable-selector__toggle ${
                isChecked ? 'is-active' : ''
              }`}
            >
              <input
                type="checkbox"
                className="weather-variable-selector__checkbox"
                checked={isChecked}
                onChange={() => onToggle(variable)}
              />
              {t(meta.labelKey)}
            </label>
          );
        })}
      </div>
      {(onClear || onResetDefault) && (
        <div className="weather-variable-selector__actions">
          {onClear && (
            <button
              type="button"
              onClick={onClear}
              className="weather-variable-selector__action"
            >
              {t('weather.selector.clear')}
            </button>
          )}
          {onResetDefault && (
            <button
              type="button"
              onClick={onResetDefault}
              className="weather-variable-selector__action"
            >
              {t('weather.selector.default')}
            </button>
          )}
        </div>
      )}
    </fieldset>
  );
}
