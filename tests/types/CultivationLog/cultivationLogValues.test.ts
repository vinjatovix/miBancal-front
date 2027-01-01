import { describe, expect, it } from 'vitest';

import {
  RECORDABLE_LOG_TYPES,
  isHandoverDirection,
  isLogAmountUnit,
  isLogConcentrationUnit,
  isLogFertilizationMethod,
  isLogMulchMaterial,
  isLogPruningIntensity,
  isLogPruningKind,
  isLogScope,
  isLogSoilMethod,
  isLogTreatmentTarget,
  isLogType
} from '../../../src/types/CultivationLog/cultivationLogValues';

const GUARDS = [
  {
    name: 'isLogType',
    guard: isLogType,
    values: [
      'watering',
      'fertilization',
      'pruning',
      'harvest',
      'treatment',
      'transplant',
      'recovery',
      'handover',
      'weeding',
      'mulching',
      'staking',
      'soilPreparation',
      'thinning',
      'prickingOut',
      'sowing',
      'seedlingPlanting'
    ]
  },
  {
    name: 'isLogScope',
    guard: isLogScope,
    values: ['bed', 'instance', 'crops']
  },
  {
    name: 'isHandoverDirection',
    guard: isHandoverDirection,
    values: ['departure', 'arrival']
  },
  {
    name: 'isLogFertilizationMethod',
    guard: isLogFertilizationMethod,
    values: ['soil', 'foliar', 'fertigation']
  },
  {
    name: 'isLogPruningKind',
    guard: isLogPruningKind,
    values: ['formation', 'maintenance', 'rejuvenation']
  },
  {
    name: 'isLogPruningIntensity',
    guard: isLogPruningIntensity,
    values: ['low', 'moderate', 'high']
  },
  {
    name: 'isLogTreatmentTarget',
    guard: isLogTreatmentTarget,
    values: ['pest', 'fungus', 'disease']
  },
  {
    name: 'isLogMulchMaterial',
    guard: isLogMulchMaterial,
    values: [
      'straw',
      'leaves',
      'grassClippings',
      'woodChips',
      'compost',
      'cardboard',
      'film',
      'other'
    ]
  },
  {
    name: 'isLogSoilMethod',
    guard: isLogSoilMethod,
    values: ['digging', 'ploughing', 'tilling', 'loosening', 'raking', 'other']
  },
  {
    name: 'isLogAmountUnit',
    guard: isLogAmountUnit,
    values: ['g', 'kg', 'ml', 'l']
  },
  {
    name: 'isLogConcentrationUnit',
    guard: isLogConcentrationUnit,
    values: ['ml/l', 'g/l']
  }
];

describe('cultivation log guards', () => {
  it.each(GUARDS)(
    '$name accepts every value of the contract',
    ({ guard, values }) => {
      expect(values.filter((value) => guard(value))).toEqual(values);
    }
  );

  it.each(GUARDS)('$name rejects anything else', ({ guard }) => {
    expect(
      ['pestCheck', 'pollination', '', 7, null].filter((value) => guard(value))
    ).toEqual([]);
  });

  it.each([
    'transplant',
    'handover',
    'sowing',
    'thinning',
    'prickingOut',
    'seedlingPlanting'
  ])('does not let a %s be recorded', (type) => {
    expect(RECORDABLE_LOG_TYPES).not.toContain(type);
  });
});
