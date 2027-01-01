import type { CultivationLogEntry } from '../../../src/types/CultivationLog/CultivationLogEntry';
import {
  buildFertilizationEntry,
  buildHandoverEntry,
  buildMulchingEntry,
  buildSoilPreparationEntry,
  buildTreatmentEntry,
  buildWateringEntry,
  logEntryId
} from './buildCultivationLogEntry';

type LooseEntry = Readonly<Record<string, unknown>>;

function invented(
  source: CultivationLogEntry,
  overrides: LooseEntry
): CultivationLogEntry {
  const loose: LooseEntry = { ...source, ...overrides };
  return loose as CultivationLogEntry & LooseEntry;
}

export const UNKNOWN_TYPE_ENTRY = invented(buildWateringEntry(), {
  id: logEntryId(901),
  type: 'pollination',
  details: { visits: 3 },
  notes: 'Pincel en las flores'
});

export const UNKNOWN_SCOPE_ENTRY = invented(buildWateringEntry(), {
  id: logEntryId(902),
  scope: 'location'
});

export const UNKNOWN_METHOD_ENTRY = invented(buildFertilizationEntry(), {
  id: logEntryId(903),
  details: {
    product: { name: 'Humus' },
    method: 'injection',
    amount: { value: 2, unit: 'kg' }
  }
});

export const UNKNOWN_UNIT_ENTRY = invented(buildFertilizationEntry(), {
  id: logEntryId(904),
  details: {
    product: { name: 'Humus' },
    method: 'soil',
    amount: { value: 2, unit: 'oz' }
  }
});

export const UNKNOWN_TARGET_ENTRY = invented(buildTreatmentEntry(), {
  id: logEntryId(905),
  details: {
    target: 'weed',
    product: { name: 'Vinagre' }
  }
});

export const UNKNOWN_PRODUCT_ENTRY = invented(buildFertilizationEntry(), {
  id: logEntryId(906),
  details: { product: { barcode: '123' }, method: 'soil' }
});

export const UNKNOWN_DIRECTION_ENTRY = invented(buildHandoverEntry(), {
  id: logEntryId(908),
  details: { direction: 'loan' }
});

export const NON_NUMERIC_AMOUNT_ENTRY = invented(buildWateringEntry(), {
  id: logEntryId(907),
  details: { amountLiters: 'mucha' }
});

export const UNKNOWN_MATERIAL_ENTRY = invented(buildMulchingEntry(), {
  id: logEntryId(909),
  details: { material: 'gravel' }
});

export const UNKNOWN_SOIL_METHOD_ENTRY = invented(buildSoilPreparationEntry(), {
  id: logEntryId(910),
  details: { method: 'blasting' }
});

export const UNKNOWN_VALUE_ENTRIES: readonly CultivationLogEntry[] = [
  UNKNOWN_TYPE_ENTRY,
  UNKNOWN_SCOPE_ENTRY,
  UNKNOWN_METHOD_ENTRY,
  UNKNOWN_UNIT_ENTRY,
  UNKNOWN_TARGET_ENTRY,
  UNKNOWN_PRODUCT_ENTRY,
  UNKNOWN_DIRECTION_ENTRY,
  NON_NUMERIC_AMOUNT_ENTRY,
  UNKNOWN_MATERIAL_ENTRY,
  UNKNOWN_SOIL_METHOD_ENTRY
];
