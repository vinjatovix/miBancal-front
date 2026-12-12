import type { JSX } from 'react';

import { t } from '../../../../../i18n/core/t';
import { formatCivilDate } from '../../../../../shared/utils/formatCivilDate';
import {
  WEATHER_VARIABLES,
  type WeatherForecastDay,
  type WeatherHistoryDay,
  type WeatherVariable
} from '../../../../../types/Weather/Weather';
import { formatPrecipitation, formatTemperature } from './weatherFormat';
import { WeatherVariableCell } from './weatherVariableColumns';
import {
  formatVariableHeader,
  getWeatherVariableMeta,
  type WeatherVariableMeta
} from './weatherVariables';

import './weatherDayTable.css';

export interface WeatherDayTableProps {
  readonly days: readonly (WeatherForecastDay | WeatherHistoryDay)[];
  readonly activeVariables?: readonly WeatherVariable[];
  readonly visuallyHidden?: boolean;
}

function ValueCell({ value }: { readonly value: string | null }): JSX.Element {
  if (value === null) {
    return (
      <td className="weather-day-table__cell weather-day-table__cell--empty">
        <span aria-hidden="true">—</span>
        <span className="sr-only">{t('weather.table.unavailable')}</span>
      </td>
    );
  }
  return <td className="weather-day-table__cell">{value}</td>;
}

export default function WeatherDayTable({
  days,
  activeVariables,
  visuallyHidden = false
}: WeatherDayTableProps): JSX.Element {
  const activeMetas: readonly WeatherVariableMeta[] =
    (activeVariables ?? []).length > 0
      ? WEATHER_VARIABLES.filter((v) => activeVariables!.includes(v)).map(
          getWeatherVariableMeta
        )
      : [];

  if (visuallyHidden) {
    return (
      <div className="sr-only">
        <WeatherDayTableElement days={days} activeMetas={activeMetas} />
      </div>
    );
  }
  return (
    <div className="weather-day-table__scroll">
      <WeatherDayTableElement days={days} activeMetas={activeMetas} />
    </div>
  );
}

function WeatherDayTableElement({
  days,
  activeMetas
}: {
  readonly days: readonly (WeatherForecastDay | WeatherHistoryDay)[];
  readonly activeMetas: readonly WeatherVariableMeta[];
}): JSX.Element {
  return (
    <table
      className="weather-day-table"
      aria-label={t('weather.table.caption')}
    >
      <thead>
        <tr>
          <th scope="col">{t('weather.table.date')}</th>
          <th scope="col">{t('weather.table.min')}</th>
          <th scope="col">{t('weather.table.max')}</th>
          <th scope="col">{t('weather.table.mean')}</th>
          <th scope="col">{t('weather.table.precipitation')}</th>
          {activeMetas.map((meta) => (
            <th key={meta.id} scope="col">
              {formatVariableHeader(meta)}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {days.map((day) => (
          <tr key={day.date}>
            <th scope="row" className="weather-day-table__date">
              {formatCivilDate(day.date)}
            </th>
            <ValueCell value={formatTemperature(day.temperature.min)} />
            <ValueCell value={formatTemperature(day.temperature.max)} />
            <ValueCell value={formatTemperature(day.temperature.mean)} />
            <ValueCell value={formatPrecipitation(day.precipitation)} />
            {activeMetas.map((meta) => (
              <WeatherVariableCell key={meta.id} day={day} meta={meta} />
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
