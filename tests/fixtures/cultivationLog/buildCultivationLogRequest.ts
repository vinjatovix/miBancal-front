import type { RecordableWork } from '../../../src/types/CultivationLog/CultivationLogEntry';
import type {
  BedWorkTarget,
  CropSetWorkTarget,
  CropWorkTarget,
  RecordCultivationLogEntryRequest
} from '../../../src/types/CultivationLog/CultivationLogRequest';
import {
  LOG_TYPES,
  type LogScope
} from '../../../src/types/CultivationLog/cultivationLogValues';
import {
  LOG_BEAN_ID,
  LOG_BED_ID,
  LOG_CROP_ID,
  logEntryId
} from './buildCultivationLogEntry';

const REQUESTED = { id: logEntryId(1), date: '2026-12-09' } as const;

function targetOf(
  scope: LogScope
): BedWorkTarget | CropWorkTarget | CropSetWorkTarget {
  if (scope === 'bed') return { scope, bedId: LOG_BED_ID };
  if (scope === 'crops') {
    return {
      scope,
      bedId: LOG_BED_ID,
      plantInstanceIds: [LOG_CROP_ID]
    };
  }
  return { scope, plantInstanceId: LOG_CROP_ID };
}

function speciesOf(scope: LogScope): { readonly plantId?: string } {
  return scope === 'bed' ? { plantId: LOG_BEAN_ID } : {};
}

function request(
  scope: LogScope,
  work: RecordableWork
): RecordCultivationLogEntryRequest {
  return { ...REQUESTED, ...targetOf(scope), ...work };
}

export function buildWateringRequest(scope: LogScope = 'bed') {
  return request(scope, { type: 'watering', details: { amountLiters: 12.5 } });
}

export function buildFertilizationRequest(scope: LogScope = 'bed') {
  return request(scope, {
    type: 'fertilization',
    details: {
      product: { gardenInputSlug: 'purin-ortiga' },
      method: 'soil',
      amount: { value: 2, unit: 'l' },
      concentration: { value: 50, unit: 'ml/l' }
    }
  });
}

export function buildPruningRequest(scope: LogScope = 'bed') {
  return request(scope, {
    type: 'pruning',
    ...speciesOf(scope),
    details: { kind: 'formation', intensity: 'high' }
  });
}

export function buildHarvestRequest(scope: LogScope = 'instance') {
  return request(scope, {
    type: 'harvest',
    ...speciesOf(scope),
    details: { yieldGrams: 800 }
  });
}

export function buildTreatmentRequest(scope: LogScope = 'bed') {
  return request(scope, {
    type: 'treatment',
    details: {
      target: 'fungus',
      product: { name: 'Caldo bordelés' },
      anomalySlug: 'mildiu'
    }
  });
}

export function buildRecoveryRequest(scope: LogScope = 'instance') {
  return request(scope, {
    type: 'recovery',
    details: { anomalySlug: 'mildiu' }
  });
}

export function buildWeedingRequest(scope: LogScope = 'bed') {
  return request(scope, { type: LOG_TYPES.weeding });
}

export function buildMulchingRequest(scope: LogScope = 'bed') {
  return request(scope, {
    type: LOG_TYPES.mulching,
    details: { material: 'straw' }
  });
}

export function buildStakingRequest(scope: LogScope = 'bed') {
  return request(scope, { type: LOG_TYPES.staking });
}

export function buildSoilPreparationRequest(scope: LogScope = 'bed') {
  return request(scope, {
    type: LOG_TYPES.soilPreparation,
    details: { method: 'loosening' }
  });
}

export function withoutDetails(
  source: RecordCultivationLogEntryRequest
): Omit<RecordCultivationLogEntryRequest, 'details'> {
  return Object.fromEntries(
    Object.entries(source).filter(([key]) => key !== 'details')
  ) as Omit<RecordCultivationLogEntryRequest, 'details'>;
}
