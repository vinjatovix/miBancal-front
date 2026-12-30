import { describe, expect, it } from 'vitest';

import {
  isHandoverDirection,
  isLogAmountUnit,
  isLogConcentrationUnit,
  isLogFertilizationMethod,
  isLogPruningIntensity,
  isLogPruningKind,
  isLogScope,
  isLogTreatmentTarget,
  isLogType,
  isRecordableLogType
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
      'handover'
    ]
  },
  {
    name: 'isRecordableLogType',
    guard: isRecordableLogType,
    values: [
      'watering',
      'fertilization',
      'pruning',
      'harvest',
      'treatment',
      'recovery'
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
      ['pollination', '', 7, null].filter((value) => guard(value))
    ).toEqual([]);
  });

  it.each(['transplant', 'handover'])(
    'does not let a %s be recorded',
    (type) => {
      expect(isRecordableLogType(type)).toBe(false);
    }
  );
});
