import { t } from '../../../i18n/core/t';
import type { I18nKey } from '../../../i18n/core/types';
import { formatQuantity } from '../../../shared/utils/formatQuantity';
import type {
  CultivationLogEntry,
  FertilizationDetails,
  PruningDetails,
  TransplantDetails,
  TreatmentDetails
} from '../../../types/CultivationLog/CultivationLogEntry';
import {
  isLogAmountUnit,
  isLogConcentrationUnit,
  isLogFertilizationMethod,
  isLogPruningIntensity,
  isLogPruningKind,
  isLogTreatmentTarget,
  isLogType
} from '../../../types/CultivationLog/cultivationLogValues';
import { bedNameText } from './logNameTexts';
import { bedState, type LogCatalog, type LogNames } from './logNames';

export interface LogDetailRow {
  readonly labelKey: I18nKey;
  readonly value: string;
  readonly href?: string;
}

interface Measure {
  readonly value: number;
  readonly unit: string;
}

const INPUTS_PATH = '/garden-inputs';
const ANOMALIES_PATH = '/anomalies';

function unavailable(): string {
  return t('cultivationLog.entry.unavailable');
}

function enumText<T extends string>(
  value: unknown,
  isKnown: (candidate: unknown) => candidate is T,
  toKey: (known: T) => I18nKey
): string {
  return isKnown(value) ? t(toKey(value)) : unavailable();
}

function measureText(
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

function amountRow(measure: Measure | undefined): LogDetailRow {
  return {
    labelKey: 'cultivationLog.entry.labels.amount',
    value: measure
      ? measureText(measure, isLogAmountUnit)
      : t('cultivationLog.entry.noAmount')
  };
}

function toMeasure(
  value: number | undefined,
  unit: string
): Measure | undefined {
  return value === undefined ? undefined : { value, unit };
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
  path: string
): Pick<LogDetailRow, 'value' | 'href'> {
  const sheet = catalog.bySlug.get(slug);
  if (sheet) return { value: sheet.name, href: `${path}/${slug}` };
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
      ...catalogValue(product.gardenInputSlug, names.gardenInputs, INPUTS_PATH)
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
  return { labelKey, ...catalogValue(slug, names.anomalies, ANOMALIES_PATH) };
}

function bedRow(
  bedId: string,
  names: LogNames,
  labelKey: I18nKey
): LogDetailRow {
  return { labelKey, value: bedNameText(bedState(bedId, names)) };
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
  details: TransplantDetails,
  names: LogNames
): readonly LogDetailRow[] {
  return [
    bedRow(details.fromBedId, names, 'cultivationLog.entry.labels.fromBed'),
    bedRow(details.toBedId, names, 'cultivationLog.entry.labels.toBed')
  ];
}

export function detailRowsOf(
  entry: CultivationLogEntry,
  names: LogNames
): readonly LogDetailRow[] {
  if (!isLogType(entry.type)) return [];
  switch (entry.type) {
    case 'watering':
      return [amountRow(toMeasure(entry.details?.amountLiters, 'l'))];
    case 'fertilization':
      return fertilizationRows(entry.details, names);
    case 'pruning':
      return pruningRows(entry.details);
    case 'harvest':
      return [amountRow(toMeasure(entry.details?.yieldGrams, 'g'))];
    case 'treatment':
      return treatmentRows(entry.details, names);
    case 'transplant':
      return transplantRows(entry.details, names);
    case 'recovery':
      return [
        anomalyRow(
          entry.details.anomalySlug,
          names,
          'cultivationLog.entry.labels.recovered'
        )
      ];
  }
}
