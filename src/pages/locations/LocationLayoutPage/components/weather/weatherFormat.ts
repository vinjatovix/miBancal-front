import { t } from '../../../../../i18n/core/t';

const dateFormatter = new Intl.DateTimeFormat('es-ES', {
  day: '2-digit',
  month: 'short',
  year: 'numeric'
});

const axisDateFormatter = new Intl.DateTimeFormat('es-ES', {
  day: '2-digit',
  month: '2-digit'
});

const dateTimeFormatter = new Intl.DateTimeFormat('es-ES', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit'
});

function roundToOne(value: number): string {
  return (Math.round(value * 10) / 10).toLocaleString('es-ES');
}

export function formatCivilDate(isoDate: string): string {
  const [year, month, day] = isoDate.split('-').map(Number);
  if (!year || !month || !day) return isoDate;
  return dateFormatter.format(new Date(year, month - 1, day));
}

export function formatAxisNumber(value: number): string {
  return roundToOne(value);
}

export function formatAxisDate(isoDate: string): string {
  const [year, month, day] = isoDate.split('-').map(Number);
  if (!year || !month || !day) return isoDate;
  return axisDateFormatter.format(new Date(year, month - 1, day));
}

export function formatDateTime(isoDateTime: string): string {
  const date = new Date(isoDateTime);
  if (Number.isNaN(date.getTime())) return isoDateTime;
  return dateTimeFormatter.format(date);
}

export function formatTemperature(value?: number): string | null {
  if (typeof value !== 'number') return null;
  return t('weather.table.temperature_value', { value: roundToOne(value) });
}

export function formatPrecipitation(value?: number): string | null {
  if (typeof value !== 'number') return null;
  return t('weather.table.precipitation_value', { value: roundToOne(value) });
}
