import type {
  CultivationLogEntry,
  FertilizationDetails,
  HandoverEntry,
  PruningDetails,
  SeedlingPlantingDetails,
  TreatmentDetails
} from '../../../types/CultivationLog/CultivationLogEntry';
import {
  isLogFertilizationMethod,
  isLogMulchMaterial,
  isLogPruningIntensity,
  isLogPruningKind,
  isLogSoilMethod,
  isLogTreatmentTarget,
  isLogType,
  LOG_TYPES,
  type LogType
} from '../../../types/CultivationLog/cultivationLogValues';
import { cropSetSubjectOf, cropSetSubjectText } from './logCropSet';
import type { LogDetailRow } from './logDetailRow';
import {
  amountRow,
  anomalyRow,
  concentrationRows,
  enumText,
  optionalEnumRow,
  productRow
} from './logDetailRowParts';
import { toMeasure } from './logMeasureText';
import type { LogNames } from './logNames';
import { isBedHandover } from './logRecordedNames';
import { transplantRows } from './transplantRows';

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

function handoverRows(
  entry: HandoverEntry,
  names: LogNames
): readonly LogDetailRow[] {
  if (!isBedHandover(entry)) return [];
  const { species, cropsCount } = cropSetSubjectOf(entry, names);
  if (!cropsCount) return [];
  return [
    {
      labelKey: 'cultivationLog.entry.labels.plants',
      value: cropSetSubjectText(species, cropsCount)
    }
  ];
}

function nurseryRows(
  details: SeedlingPlantingDetails | undefined
): readonly LogDetailRow[] {
  if (!details?.nursery) return [];
  return [
    {
      labelKey: 'cultivationLog.entry.labels.nursery',
      value: details.nursery
    }
  ];
}

type EntryOf<T extends LogType> = Extract<
  CultivationLogEntry,
  { readonly type: T }
>;

type DetailRowsBuilders = {
  readonly [T in LogType]: (
    entry: EntryOf<T>,
    names: LogNames
  ) => readonly LogDetailRow[];
};

function noRows(): readonly LogDetailRow[] {
  return [];
}

const DETAIL_ROWS_BUILDERS: DetailRowsBuilders = {
  [LOG_TYPES.watering]: ({ details }) => [
    amountRow(toMeasure(details?.amountLiters, 'l'))
  ],
  [LOG_TYPES.fertilization]: ({ details }, names) =>
    fertilizationRows(details, names),
  [LOG_TYPES.pruning]: ({ details }) => pruningRows(details),
  [LOG_TYPES.harvest]: ({ details }) => [
    amountRow(toMeasure(details?.yieldGrams, 'g'))
  ],
  [LOG_TYPES.treatment]: ({ details }, names) => treatmentRows(details, names),
  [LOG_TYPES.recovery]: ({ details }, names) => [
    anomalyRow(
      details.anomalySlug,
      names,
      'cultivationLog.entry.labels.recovered'
    )
  ],
  [LOG_TYPES.mulching]: ({ details }) =>
    optionalEnumRow(
      details?.material,
      'cultivationLog.entry.labels.material',
      isLogMulchMaterial,
      (material) => `cultivationLog.material.${material}`
    ),
  [LOG_TYPES.soilPreparation]: ({ details }) =>
    optionalEnumRow(
      details?.method,
      'cultivationLog.entry.labels.soilMethod',
      isLogSoilMethod,
      (method) => `cultivationLog.soilMethod.${method}`
    ),
  [LOG_TYPES.transplant]: transplantRows,
  [LOG_TYPES.prickingOut]: transplantRows,
  [LOG_TYPES.handover]: handoverRows,
  [LOG_TYPES.seedlingPlanting]: ({ details }) => nurseryRows(details),
  [LOG_TYPES.weeding]: noRows,
  [LOG_TYPES.staking]: noRows,
  [LOG_TYPES.sowing]: noRows,
  [LOG_TYPES.thinning]: noRows
};

function rowsOfType<T extends LogType>(
  type: T,
  entry: EntryOf<T>,
  names: LogNames
): readonly LogDetailRow[] {
  return DETAIL_ROWS_BUILDERS[type](entry, names);
}

export function detailRowsOf(
  entry: CultivationLogEntry,
  names: LogNames
): readonly LogDetailRow[] {
  return isLogType(entry.type) ? rowsOfType(entry.type, entry, names) : [];
}
