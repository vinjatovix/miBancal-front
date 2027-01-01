import { t } from '../../../i18n/core/t';
import type { I18nKey } from '../../../i18n/core/types';
import { anomalyPath, gardenInputPath } from '../../../shared/seo/recordPaths';
import {
  isLogAmountUnit,
  isLogConcentrationUnit
} from '../../../types/CultivationLog/cultivationLogValues';
import type { LogDetailRow } from './logDetailRow';
import { measureText, unavailable, type Measure } from './logMeasureText';
import type { LogCatalog, LogNames } from './logNames';

export function enumText<T extends string>(
  value: unknown,
  isKnown: (candidate: unknown) => candidate is T,
  toKey: (known: T) => I18nKey
): string {
  return isKnown(value) ? t(toKey(value)) : unavailable();
}

export function amountRow(measure: Measure | undefined): LogDetailRow {
  return {
    labelKey: 'cultivationLog.entry.labels.amount',
    value: measure
      ? measureText(measure, isLogAmountUnit)
      : t('cultivationLog.entry.noAmount')
  };
}

export function concentrationRows(
  concentration: Measure | undefined
): readonly LogDetailRow[] {
  if (!concentration) return [];
  return [
    {
      labelKey: 'cultivationLog.entry.labels.concentration',
      value: measureText(concentration, isLogConcentrationUnit)
    }
  ];
}

function catalogValue(
  slug: string,
  catalog: LogCatalog<{ readonly name: string }>,
  toPath: (slug: string) => string
): Pick<LogDetailRow, 'value' | 'href'> {
  const sheet = catalog.bySlug.get(slug);
  if (sheet) return { value: sheet.name, href: toPath(slug) };
  if (catalog.isLoading) return { value: t('cultivationLog.entry.loading') };
  if (catalog.error) return { value: slug };
  return { value: t('cultivationLog.entry.notInCatalog', { slug }) };
}

export function productRow(
  product: Partial<Record<string, unknown>> | undefined,
  names: LogNames
): LogDetailRow {
  const labelKey = 'cultivationLog.entry.labels.product';
  if (typeof product?.gardenInputSlug === 'string') {
    return {
      labelKey,
      ...catalogValue(
        product.gardenInputSlug,
        names.gardenInputs,
        gardenInputPath
      )
    };
  }
  return {
    labelKey,
    value: typeof product?.name === 'string' ? product.name : unavailable()
  };
}

export function anomalyRow(
  slug: string,
  names: LogNames,
  labelKey: I18nKey
): LogDetailRow {
  return { labelKey, ...catalogValue(slug, names.anomalies, anomalyPath) };
}

export function optionalEnumRow<T extends string>(
  value: unknown,
  labelKey: I18nKey,
  isKnown: (candidate: unknown) => candidate is T,
  toKey: (known: T) => I18nKey
): readonly LogDetailRow[] {
  if (value === undefined) return [];
  return [{ labelKey, value: enumText(value, isKnown, toKey) }];
}
