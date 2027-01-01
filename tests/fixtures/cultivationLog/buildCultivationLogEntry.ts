import type {
  CultivationLogEntry,
  HandoverEntry,
  PrickingOutEntry,
  SeedlingPlantingEntry,
  SowingEntry,
  ThinningEntry,
  TransplantEntry,
  TransplantSetEntry
} from '../../../src/types/CultivationLog/CultivationLogEntry';
import {
  LOG_SCOPES,
  LOG_TYPES
} from '../../../src/types/CultivationLog/cultivationLogValues';

type EntryOf<T extends CultivationLogEntry['type']> = Extract<
  CultivationLogEntry,
  { readonly type: T }
>;

export const LOG_BED_ID = '3fa85f64-5717-4562-b3fc-2c963f66afa6';
export const LOG_OTHER_BED_ID = '4fa85f64-5717-4562-b3fc-2c963f66afa7';
export const LOG_DELETED_BED_ID = '5fa85f64-5717-4562-b3fc-2c963f66afa8';
export const LOG_ABSENT_BED_ID = '6fa85f64-5717-4562-b3fc-2c963f66afa9';
export const LOG_CROP_ID = '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d';
export const LOG_RETIRED_CROP_ID = '2a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5e';
export const LOG_TOMATO_ID = '9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d';
export const LOG_BEAN_ID = '8a1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6e';

export function logEntryId(index: number): string {
  return `00000000-0000-4000-9000-${String(index).padStart(12, '0')}`;
}

const RECORDED = {
  id: logEntryId(1),
  bedId: LOG_BED_ID,
  date: '2026-12-09',
  recordedAt: '2026-12-09T09:30:00.000Z'
} as const;

const CROP_SET = {
  scope: LOG_SCOPES.crops,
  plantInstanceIds: [LOG_CROP_ID, LOG_RETIRED_CROP_ID],
  cropsSnapshot: [
    { plantInstanceId: LOG_CROP_ID, plantId: LOG_TOMATO_ID },
    { plantInstanceId: LOG_RETIRED_CROP_ID, plantId: LOG_TOMATO_ID }
  ]
} as const;

export function buildWateringEntry(
  overrides: Partial<EntryOf<typeof LOG_TYPES.watering>> = {}
): EntryOf<typeof LOG_TYPES.watering> {
  return {
    ...RECORDED,
    scope: 'bed',
    type: 'watering',
    details: { amountLiters: 12.5 },
    ...overrides
  };
}

export function buildFertilizationEntry(
  overrides: Partial<EntryOf<typeof LOG_TYPES.fertilization>> = {}
): EntryOf<typeof LOG_TYPES.fertilization> {
  return {
    ...RECORDED,
    scope: 'bed',
    type: 'fertilization',
    details: {
      product: { gardenInputSlug: 'purin-ortiga' },
      method: 'fertigation',
      amount: { value: 2, unit: 'l' },
      concentration: { value: 50, unit: 'ml/l' }
    },
    ...overrides
  };
}

export function buildPruningEntry(
  overrides: Partial<EntryOf<typeof LOG_TYPES.pruning>> = {}
): EntryOf<typeof LOG_TYPES.pruning> {
  return {
    ...RECORDED,
    scope: 'instance',
    plantInstanceId: LOG_CROP_ID,
    type: 'pruning',
    details: { kind: 'maintenance', intensity: 'low' },
    ...overrides
  };
}

export function buildHarvestEntry(
  overrides: Partial<EntryOf<typeof LOG_TYPES.harvest>> = {}
): EntryOf<typeof LOG_TYPES.harvest> {
  return {
    ...RECORDED,
    scope: 'instance',
    plantInstanceId: LOG_CROP_ID,
    type: 'harvest',
    details: { yieldGrams: 800 },
    ...overrides
  };
}

export function buildBedHarvestEntry(
  overrides: Partial<EntryOf<typeof LOG_TYPES.harvest>> = {}
): EntryOf<typeof LOG_TYPES.harvest> {
  return {
    ...RECORDED,
    scope: 'bed',
    plantId: LOG_BEAN_ID,
    type: 'harvest',
    details: { yieldGrams: 800 },
    ...overrides
  };
}

export function buildCropSetHarvestEntry(
  overrides: Partial<EntryOf<typeof LOG_TYPES.harvest>> = {}
): EntryOf<typeof LOG_TYPES.harvest> {
  return {
    ...RECORDED,
    ...CROP_SET,
    type: 'harvest',
    details: { yieldGrams: 1600 },
    ...overrides
  };
}

export function buildTreatmentEntry(
  overrides: Partial<EntryOf<typeof LOG_TYPES.treatment>> = {}
): EntryOf<typeof LOG_TYPES.treatment> {
  return {
    ...RECORDED,
    scope: 'bed',
    type: 'treatment',
    details: {
      target: 'fungus',
      product: { name: 'Caldo bordelés' },
      amount: { value: 0.04, unit: 'kg' },
      concentration: { value: 10, unit: 'g/l' },
      anomalySlug: 'mildiu'
    },
    ...overrides
  };
}

export function buildTransplantEntry(
  overrides: Partial<TransplantEntry> = {}
): TransplantEntry {
  return {
    ...RECORDED,
    bedId: LOG_OTHER_BED_ID,
    scope: 'instance',
    plantInstanceId: LOG_CROP_ID,
    type: 'transplant',
    details: { fromBedId: LOG_BED_ID, toBedId: LOG_OTHER_BED_ID },
    ...overrides
  };
}

export function buildTransplantSetEntry(
  overrides: Partial<TransplantSetEntry> = {}
): TransplantSetEntry {
  return {
    ...RECORDED,
    ...CROP_SET,
    bedId: LOG_OTHER_BED_ID,
    type: LOG_TYPES.transplant,
    details: { fromBedId: LOG_BED_ID, toBedId: LOG_OTHER_BED_ID },
    ...overrides
  };
}

export function buildRecoveryEntry(
  overrides: Partial<EntryOf<typeof LOG_TYPES.recovery>> = {}
): EntryOf<typeof LOG_TYPES.recovery> {
  return {
    ...RECORDED,
    scope: 'instance',
    plantInstanceId: LOG_CROP_ID,
    type: 'recovery',
    details: { anomalySlug: 'mildiu' },
    ...overrides
  };
}

export function buildHandoverEntry(
  overrides: Partial<HandoverEntry> = {}
): HandoverEntry {
  return {
    ...RECORDED,
    scope: 'bed',
    bedName: 'Maceta grande',
    cropsSnapshot: [],
    type: 'handover',
    details: { direction: 'departure' },
    recordedBy: 'ana',
    ...overrides
  };
}

export function buildCropHandoverEntry(
  overrides: Partial<HandoverEntry> = {}
): HandoverEntry {
  return buildHandoverEntry({
    scope: 'instance',
    bedName: 'Bancal norte',
    plantInstanceId: LOG_CROP_ID,
    cropsSnapshot: [{ plantInstanceId: LOG_CROP_ID, plantId: LOG_TOMATO_ID }],
    ...overrides
  });
}

export function buildWeedingEntry(
  overrides: Partial<EntryOf<typeof LOG_TYPES.weeding>> = {}
): EntryOf<typeof LOG_TYPES.weeding> {
  return {
    ...RECORDED,
    scope: LOG_SCOPES.bed,
    type: LOG_TYPES.weeding,
    ...overrides
  };
}

export function buildMulchingEntry(
  overrides: Partial<EntryOf<typeof LOG_TYPES.mulching>> = {}
): EntryOf<typeof LOG_TYPES.mulching> {
  return {
    ...RECORDED,
    scope: LOG_SCOPES.bed,
    type: LOG_TYPES.mulching,
    details: { material: 'straw' },
    ...overrides
  };
}

export function buildStakingEntry(
  overrides: Partial<EntryOf<typeof LOG_TYPES.staking>> = {}
): EntryOf<typeof LOG_TYPES.staking> {
  return {
    ...RECORDED,
    scope: LOG_SCOPES.bed,
    type: LOG_TYPES.staking,
    ...overrides
  };
}

export function buildSoilPreparationEntry(
  overrides: Partial<EntryOf<typeof LOG_TYPES.soilPreparation>> = {}
): EntryOf<typeof LOG_TYPES.soilPreparation> {
  return {
    ...RECORDED,
    scope: LOG_SCOPES.bed,
    type: LOG_TYPES.soilPreparation,
    details: { method: 'digging' },
    ...overrides
  };
}

export function buildSowingEntry(
  overrides: Partial<SowingEntry> = {}
): SowingEntry {
  return {
    ...RECORDED,
    ...CROP_SET,
    type: LOG_TYPES.sowing,
    ...overrides
  };
}

export function buildThinningEntry(
  overrides: Partial<ThinningEntry> = {}
): ThinningEntry {
  return {
    ...RECORDED,
    ...CROP_SET,
    type: LOG_TYPES.thinning,
    ...overrides
  };
}

export function buildPrickingOutEntry(
  overrides: Partial<PrickingOutEntry> = {}
): PrickingOutEntry {
  return {
    ...RECORDED,
    ...CROP_SET,
    bedId: LOG_OTHER_BED_ID,
    type: LOG_TYPES.prickingOut,
    details: { fromBedId: LOG_BED_ID, toBedId: LOG_OTHER_BED_ID },
    ...overrides
  };
}

export function buildSeedlingPlantingEntry(
  overrides: Partial<SeedlingPlantingEntry> = {}
): SeedlingPlantingEntry {
  return {
    ...RECORDED,
    ...CROP_SET,
    type: LOG_TYPES.seedlingPlanting,
    ...overrides
  };
}

export function buildEntryOfEachType(): readonly CultivationLogEntry[] {
  return [
    buildWateringEntry({ id: logEntryId(11) }),
    buildFertilizationEntry({ id: logEntryId(12) }),
    buildPruningEntry({ id: logEntryId(13) }),
    buildHarvestEntry({ id: logEntryId(14) }),
    buildTreatmentEntry({ id: logEntryId(15) }),
    buildTransplantEntry({ id: logEntryId(16) }),
    buildRecoveryEntry({ id: logEntryId(17) }),
    buildHandoverEntry({ id: logEntryId(18), permission: 'owner' }),
    buildWeedingEntry({ id: logEntryId(19) }),
    buildMulchingEntry({ id: logEntryId(20) }),
    buildStakingEntry({ id: logEntryId(21) }),
    buildSoilPreparationEntry({ id: logEntryId(22) }),
    buildSowingEntry({ id: logEntryId(23) }),
    buildThinningEntry({ id: logEntryId(24) }),
    buildPrickingOutEntry({ id: logEntryId(25) }),
    buildSeedlingPlantingEntry({ id: logEntryId(26) })
  ];
}
