import { t } from '../../../../../i18n/core/t';
import type {
  WeatherMinMaxMean,
  WeatherMoon,
  WeatherPhotoperiod,
  WeatherSoilLayer,
  WeatherSoilLayers,
  WeatherVapourPressureDeficit,
  WeatherWind
} from '../../../../../types/Weather/Weather';

function roundToOne(value: number): string {
  return (Math.round(value * 10) / 10).toLocaleString('es-ES');
}

export function formatScalar(value?: number, unit?: string): string | null {
  if (typeof value !== 'number') {
    return null;
  }
  const formatted = roundToOne(value);
  if (!unit || unit.trim() === '') {
    return formatted;
  }
  return `${formatted} ${unit}`;
}

export function formatVpd(
  vpd?: WeatherVapourPressureDeficit,
  unit?: string
): string | null {
  if (!vpd || typeof vpd.max !== 'number') {
    return null;
  }
  return formatScalar(vpd.max, unit);
}

export function formatMinMaxMean(
  data?: WeatherMinMaxMean,
  unit?: string
): string | null {
  if (!data) {
    return null;
  }
  const hasMin = typeof data.min === 'number';
  const hasMax = typeof data.max === 'number';
  const hasMean = typeof data.mean === 'number';

  if (!hasMin && !hasMax && !hasMean) {
    return null;
  }

  const resolvedUnit = unit && unit.trim() !== '' ? ` ${unit}` : '';

  if (hasMin && hasMax && hasMean) {
    return `${roundToOne(data.min!)}–${roundToOne(data.max!)}${resolvedUnit} (${t('weather.table.mean').toLowerCase()} ${roundToOne(data.mean!)}${resolvedUnit})`;
  }

  if (hasMin && hasMax) {
    return `${roundToOne(data.min!)}–${roundToOne(data.max!)}${resolvedUnit}`;
  }

  if (hasMean) {
    return `${roundToOne(data.mean!)}${resolvedUnit}`;
  }

  if (hasMin) {
    return `${roundToOne(data.min!)}${resolvedUnit}`;
  }

  return `${roundToOne(data.max!)}${resolvedUnit}`;
}

export function formatSoilLayer(
  layer: WeatherSoilLayer,
  unit?: string
): string {
  const valueFormatted = roundToOne(layer.mean);
  const resolvedUnit = unit && unit.trim() !== '' ? unit.trim() : '';
  if (layer.fromCm === layer.toCm) {
    return resolvedUnit !== ''
      ? t('weather.table.soil_point_layer', {
          depth: layer.fromCm,
          value: valueFormatted,
          unit: resolvedUnit
        })
      : `${layer.fromCm} cm: ${valueFormatted}`;
  }
  return resolvedUnit !== ''
    ? t('weather.table.soil_band_layer', {
        from: layer.fromCm,
        to: layer.toCm,
        value: valueFormatted,
        unit: resolvedUnit
      })
    : `${layer.fromCm}–${layer.toCm} cm: ${valueFormatted}`;
}

export function formatSoilLayers(
  layers?: WeatherSoilLayers,
  unit?: string
): readonly string[] | null {
  if (!layers || layers.length === 0) {
    return null;
  }
  return layers.map((layer) => formatSoilLayer(layer, unit));
}

function extractTime(dateTime?: string): string | undefined {
  if (!dateTime) return undefined;
  const parts = dateTime.split('T');
  return parts[1] ?? dateTime;
}

export interface FormattedPhotoperiod {
  readonly daylight: string;
  readonly sunTimes?: string;
}

export function formatPhotoperiod(
  photoperiod?: WeatherPhotoperiod
): FormattedPhotoperiod | null {
  if (!photoperiod) {
    return null;
  }
  const { daylightSeconds, sunrise, sunset } = photoperiod;
  if (typeof daylightSeconds !== 'number' && !sunrise && !sunset) {
    return null;
  }

  const hours =
    typeof daylightSeconds === 'number'
      ? roundToOne(daylightSeconds / 3600)
      : '0';
  const daylight = t('weather.table.photoperiod_daylight', { hours });

  const riseTime = extractTime(sunrise);
  const setTime = extractTime(sunset);
  const sunTimes =
    riseTime && setTime
      ? t('weather.table.photoperiod_sun', {
          sunrise: riseTime,
          sunset: setTime
        })
      : undefined;

  return { daylight, sunTimes };
}

export function formatWind(wind?: WeatherWind, unit?: string): string | null {
  if (!wind) {
    return null;
  }
  const hasSpeed = typeof wind.speedMax === 'number';
  const hasGusts = typeof wind.gustsMax === 'number';

  if (!hasSpeed && !hasGusts) {
    return null;
  }

  const resolvedUnit = unit && unit.trim() !== '' ? ` ${unit}` : '';

  if (hasSpeed && hasGusts) {
    if (unit === 'km/h') {
      return t('weather.table.wind_summary', {
        speed: roundToOne(wind.speedMax!),
        gusts: roundToOne(wind.gustsMax!)
      });
    }
    return `${roundToOne(wind.speedMax!)}${resolvedUnit} (racha ${roundToOne(wind.gustsMax!)}${resolvedUnit})`;
  }

  if (hasSpeed) {
    return `${roundToOne(wind.speedMax!)}${resolvedUnit}`;
  }

  return `Racha: ${roundToOne(wind.gustsMax!)}${resolvedUnit}`;
}

export interface FormattedMoon {
  readonly phaseName: string;
  readonly times?: string;
}

function resolveMoonPhaseName(phase: number): string {
  const normalized = ((phase % 1) + 1) % 1;
  if (normalized < 0.03 || normalized >= 0.97) {
    return t('weather.moon_phases.new');
  }
  if (normalized < 0.22) {
    return t('weather.moon_phases.waxing_crescent');
  }
  if (normalized < 0.28) {
    return t('weather.moon_phases.first_quarter');
  }
  if (normalized < 0.47) {
    return t('weather.moon_phases.waxing_gibbous');
  }
  if (normalized < 0.53) {
    return t('weather.moon_phases.full');
  }
  if (normalized < 0.72) {
    return t('weather.moon_phases.waning_gibbous');
  }
  if (normalized < 0.78) {
    return t('weather.moon_phases.last_quarter');
  }
  return t('weather.moon_phases.waning_crescent');
}

export function formatMoon(moon?: WeatherMoon): FormattedMoon | null {
  if (!moon || typeof moon.phase !== 'number') {
    return null;
  }
  const phaseName = resolveMoonPhaseName(moon.phase);
  const riseTime = extractTime(moon.moonrise);
  const setTime = extractTime(moon.moonset);
  const times =
    riseTime && setTime
      ? t('weather.table.moon_times', {
          rise: riseTime,
          set: setTime
        })
      : undefined;

  return { phaseName, times };
}
