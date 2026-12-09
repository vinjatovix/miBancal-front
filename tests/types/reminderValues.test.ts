import { describe, expect, it } from 'vitest';

import {
  isReminderDeferralReason,
  isReminderOutlookEntry,
  isReminderResolutionCode,
  isReminderScope,
  isReminderStatus,
  isReminderType
} from '../../src/types/Reminder/reminderValues';

const INVENTED_VALUES = [
  '',
  'unknown',
  'weatherAlert',
  'frostWindow',
  'heat',
  'snoozed',
  'mulching',
  'archived',
  'location'
];

describe.each([
  [
    'isReminderType',
    isReminderType,
    [
      'watering',
      'fertilization',
      'pruning',
      'treatment',
      'rotation',
      'harvest',
      'transplant'
    ]
  ],
  ['isReminderStatus', isReminderStatus, ['pending', 'completed', 'dismissed']],
  ['isReminderScope', isReminderScope, ['bed', 'crops']],
  [
    'isReminderOutlookEntry',
    isReminderOutlookEntry,
    ['emergenceWindow', 'weatherRisk']
  ],
  ['isReminderDeferralReason', isReminderDeferralReason, ['rain']],
  [
    'isReminderResolutionCode',
    isReminderResolutionCode,
    [
      'actionLogged',
      'anomalyRecovered',
      'instanceRemoved',
      'bedRemoved',
      'bedEmptied',
      'riskSubsided'
    ]
  ]
] as const)('%s', (_name, guard, contractValues) => {
  it.each(contractValues)('accepts the contract value %s', (value) => {
    expect(guard(value)).toBe(true);
  });

  it.each(INVENTED_VALUES)('rejects the value "%s"', (value) => {
    expect(guard(value)).toBe(false);
  });
});
