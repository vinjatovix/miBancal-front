import { t } from '../../../i18n/core/t';
import { formatQuantity } from '../../../shared/utils/formatQuantity';

export interface Measure {
  readonly value: number;
  readonly unit: string;
}

export function unavailable(): string {
  return t('cultivationLog.entry.unavailable');
}

export function toMeasure(
  value: number | undefined,
  unit: string
): Measure | undefined {
  return value === undefined ? undefined : { value, unit };
}

export function measureText(
  measure: Measure,
  isKnownUnit: (unit: unknown) => boolean
): string {
  const isReadable =
    Number.isFinite(measure.value) &&
    measure.value > 0 &&
    isKnownUnit(measure.unit);
  if (!isReadable) return unavailable();
  return t('cultivationLog.entry.quantity', {
    value: formatQuantity(measure.value),
    unit: measure.unit
  });
}
