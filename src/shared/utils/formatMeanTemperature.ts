import { t } from '../../i18n/core/t';
import type { MeanTemperatureBand } from '../../types/Anomaly/Anomaly';
import { formatDecimal } from './formatDecimal';

export function formatMeanTemperature(
  band?: MeanTemperatureBand | null
): string {
  if (!band) {
    return '';
  }

  const { min, max } = band;

  if (min !== undefined && max !== undefined) {
    return t('anomaly.risk_season.media_temp_range', {
      min: formatDecimal(min),
      max: formatDecimal(max)
    });
  }

  if (min !== undefined) {
    return t('anomaly.risk_season.media_temp_min', {
      min: formatDecimal(min)
    });
  }

  if (max !== undefined) {
    return t('anomaly.risk_season.media_temp_max', {
      max: formatDecimal(max)
    });
  }

  return '';
}
