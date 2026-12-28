import { t } from '../../../i18n/core/t';
import type { I18nKey } from '../../../i18n/core/types';
import { anomalyPath, gardenInputPath } from '../../../shared/seo/recordPaths';
import type {
  CultivationLogEntry,
  FertilizationDetails,
  PruningDetails,
  TransplantEntry,
  TreatmentDetails
} from '../../../types/CultivationLog/CultivationLogEntry';
import {
  isLogAmountUnit,
  isLogConcentrationUnit,
  isLogFertilizationMethod,
  isLogPruningIntensity,
  isLogPruningKind,
  isLogTreatmentTarget,
  isLogType,
  LOG_TYPES
} from '../../../types/CultivationLog/cultivationLogValues';
import type { NameState } from './logGarden';
import {
  measureText,
  toMeasure,
  unavailable,
  type Measure
} from './logMeasureText';
import { bedNameText } from './logNameTexts';
import {
  bedState,
  isDeletedBed,
  type LogBedName,
  type LogCatalog,
  type LogNames
} from './logNames';

export interface LogDetailRow {
  readonly labelKey: I18nKey;
  readonly value: string;
  readonly href?: string;
  readonly isBedDeleted?: boolean;
}

function enumText<T extends string>(
  value: unknown,
  isKnown: (candidate: unknown) => candidate is T,
  toKey: (known: T) => I18nKey
): string {
  return isKnown(value) ? t(toKey(value)) : unavailable();
}

function amountRow(measure: Measure | undefined): LogDetailRow {
  return {
    labelKey: 'cultivationLog.entry.labels.amount',
    value: measure
      ? measureText(measure, isLogAmountUnit)
      : t('cultivationLog.entry.noAmount')
  };
}

function concentrationRows(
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

function productRow(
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

function anomalyRow(
  slug: string,
  names: LogNames,
  labelKey: I18nKey
): LogDetailRow {
  return { labelKey, ...catalogValue(slug, names.anomalies, anomalyPath) };
}

function bedRow(state: NameState<LogBedName>, labelKey: I18nKey): LogDetailRow {
  return {
    labelKey,
    value: bedNameText(state),
    isBedDeleted: isDeletedBed(state)
  };
}

function optionalEnumRow<T extends string>(
  value: unknown,
  labelKey: I18nKey,
  isKnown: (candidate: unknown) => candidate is T,
  toKey: (known: T) => I18nKey
): readonly LogDetailRow[] {
  if (value === undefined) return [];
  return [{ labelKey, value: enumText(value, isKnown, toKey) }];
}

function fertilizationRows(
  details: FertilizationDetails,
  names: LogNames
): readonly LogDetailRow[] {
  return [
    productRow({ ...details.product }, names),
    {
      labelKey: 'cultivationLog.entry.labels.method',
      value: enumText(
        details.method,
        isLogFertilizationMethod,
        (method) => `cultivationLog.method.${method}`
      )
    },
    amountRow(details.amount),
    ...concentrationRows(details.concentration)
  ];
}

function pruningRows(
  details: PruningDetails | undefined
): readonly LogDetailRow[] {
  return [
    ...optionalEnumRow(
      details?.kind,
      'cultivationLog.entry.labels.kind',
      isLogPruningKind,
      (kind) => `cultivationLog.kind.${kind}`
    ),
    ...optionalEnumRow(
      details?.intensity,
      'cultivationLog.entry.labels.intensity',
      isLogPruningIntensity,
      (intensity) => `cultivationLog.intensity.${intensity}`
    )
  ];
}

function treatmentRows(
  details: TreatmentDetails,
  names: LogNames
): readonly LogDetailRow[] {
  return [
    {
      labelKey: 'cultivationLog.entry.labels.target',
      value: enumText(
        details.target,
        isLogTreatmentTarget,
        (target) => `cultivationLog.target.${target}`
      )
    },
    productRow({ ...details.product }, names),
    amountRow(details.amount),
    ...concentrationRows(details.concentration),
    ...(details.anomalySlug
      ? [
          anomalyRow(
            details.anomalySlug,
            names,
            'cultivationLog.entry.labels.anomaly'
          )
        ]
      : [])
  ];
}

function transplantRows(
  {
    details,
    bedName,
    locationName,
    originBedName,
    permission
  }: TransplantEntry,
  names: LogNames
): readonly LogDetailRow[] {
  return [
    bedRow(
      bedState(
        details.fromBedId,
        { bedName: originBedName, permission },
        names
      ),
      'cultivationLog.entry.labels.fromBed'
    ),
    bedRow(
      bedState(details.toBedId, { bedName, locationName, permission }, names),
      'cultivationLog.entry.labels.toBed'
    )
  ];
}

export function detailRowsOf(
  entry: CultivationLogEntry,
  names: LogNames
): readonly LogDetailRow[] {
  if (!isLogType(entry.type)) return [];
  switch (entry.type) {
    case LOG_TYPES.watering:
      return [amountRow(toMeasure(entry.details?.amountLiters, 'l'))];
    case LOG_TYPES.fertilization:
      return fertilizationRows(entry.details, names);
    case LOG_TYPES.pruning:
      return pruningRows(entry.details);
    case LOG_TYPES.harvest:
      return [amountRow(toMeasure(entry.details?.yieldGrams, 'g'))];
    case LOG_TYPES.treatment:
      return treatmentRows(entry.details, names);
    case LOG_TYPES.transplant:
      return transplantRows(entry, names);
    case LOG_TYPES.recovery:
      return [
        anomalyRow(
          entry.details.anomalySlug,
          names,
          'cultivationLog.entry.labels.recovered'
        )
      ];
  }
}
