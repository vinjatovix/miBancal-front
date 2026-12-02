import type { JSX } from 'react';

import { t } from '../../../../../i18n/core/t';
import type {
  WeatherForecastDay,
  WeatherHistoryDay
} from '../../../../../types/Weather/Weather';
import {
  formatMinMaxMean,
  formatMoon,
  formatPhotoperiod,
  formatScalar,
  formatSoilLayers,
  formatVpd,
  formatWind
} from './weatherVariableFormat';
import type { WeatherVariableMeta } from './weatherVariables';
import { formatWeatherCode } from './weatherWmoCodes';

function UnavailableCell(): JSX.Element {
  return (
    <td className="weather-day-table__cell weather-day-table__cell--empty">
      <span aria-hidden="true">—</span>
      <span className="sr-only">{t('weather.table.unavailable')}</span>
    </td>
  );
}

function extractScalarValue(
  day: WeatherForecastDay | WeatherHistoryDay,
  meta: WeatherVariableMeta
): string | null {
  const unit = t(meta.unitKey);

  switch (meta.id) {
    case 'et0':
      return formatScalar(day.et0, unit);
    case 'precipitationHours':
      return formatScalar(day.precipitationHours, unit);
    case 'solarRadiation':
      return formatScalar(day.solarRadiation?.shortwaveSum, unit);
    case 'leafWetness':
      return 'leafWetness' in day
        ? formatScalar(day.leafWetness?.probabilityMean, unit)
        : null;
    case 'vpd':
      return formatVpd(day.vpd, unit);
    case 'relativeHumidity':
      return formatMinMaxMean(day.relativeHumidity, unit);
    case 'precipitationProbability':
      return 'precipitationProbability' in day
        ? formatMinMaxMean(day.precipitationProbability, unit)
        : null;
    case 'wind':
      return formatWind(day.wind, unit);
    case 'weatherCode':
      return formatWeatherCode(day.weatherCode);
    default:
      return null;
  }
}

export interface WeatherVariableCellProps {
  readonly day: WeatherForecastDay | WeatherHistoryDay;
  readonly meta: WeatherVariableMeta;
}

export function WeatherVariableCell({
  day,
  meta
}: WeatherVariableCellProps): JSX.Element {
  if (meta.form === 'soil') {
    const layers =
      meta.id === 'soilTemperature' ? day.soilTemperature : day.soilMoisture;
    const formattedLayers = formatSoilLayers(layers, t(meta.unitKey));
    if (!formattedLayers) {
      return <UnavailableCell />;
    }
    return (
      <td className="weather-day-table__cell">
        <div className="weather-day-table__soil-layers">
          {formattedLayers.map((layerStr) => (
            <div key={layerStr}>{layerStr}</div>
          ))}
        </div>
      </td>
    );
  }

  if (meta.form === 'photoperiod') {
    const photoperiod = formatPhotoperiod(day.photoperiod);
    if (!photoperiod) {
      return <UnavailableCell />;
    }
    return (
      <td className="weather-day-table__cell">
        <div>{photoperiod.daylight}</div>
        {photoperiod.sunTimes && (
          <div className="weather-day-table__subtext">
            {photoperiod.sunTimes}
          </div>
        )}
      </td>
    );
  }

  if (meta.form === 'moon') {
    const moon = formatMoon(day.moon);
    if (!moon) {
      return <UnavailableCell />;
    }
    return (
      <td className="weather-day-table__cell">
        <div>{moon.phaseName}</div>
        {moon.times && (
          <div className="weather-day-table__subtext">{moon.times}</div>
        )}
      </td>
    );
  }

  const formatted = extractScalarValue(day, meta);

  if (formatted === null) {
    return <UnavailableCell />;
  }

  return <td className="weather-day-table__cell">{formatted}</td>;
}
