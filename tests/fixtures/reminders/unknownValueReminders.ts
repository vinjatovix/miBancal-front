import type { Reminder } from '../../../src/types/Reminder/Reminder';
import { buildReminder, reminderId } from './buildReminder';

type LooseReminder = Omit<
  Reminder,
  'scope' | 'type' | 'status' | 'cause' | 'deferral' | 'resolutionCode'
> & {
  readonly scope: string;
  readonly type: string;
  readonly status: string;
  readonly cause?: { readonly kind: string; readonly outlookEntry?: string };
  readonly deferral?: {
    readonly originalDate: string;
    readonly reason: string;
  };
  readonly resolutionCode?: string;
};

function invented(overrides: Partial<LooseReminder>): Reminder {
  const loose: LooseReminder = { ...buildReminder(), ...overrides };
  return loose as Reminder;
}

export const UNKNOWN_CAUSE_KIND_REMINDER = invented({
  id: reminderId(901),
  origin: 'system',
  cause: { kind: 'weatherAlert' }
});

export const UNKNOWN_OUTLOOK_ENTRY_REMINDER = invented({
  id: reminderId(902),
  origin: 'system',
  type: 'treatment',
  anomalySlug: 'mildiu',
  cause: { kind: 'anomalyRisk', outlookEntry: 'frostWindow' }
});

export const UNKNOWN_DEFERRAL_REASON_REMINDER = invented({
  id: reminderId(903),
  origin: 'system',
  cause: { kind: 'followUp' },
  deferral: { originalDate: '2026-12-08', reason: 'heat' }
});

export const UNKNOWN_RESOLUTION_CODE_REMINDER = invented({
  id: reminderId(904),
  origin: 'system',
  cause: { kind: 'followUp' },
  status: 'dismissed',
  resolvedAt: '2026-12-09T06:00:00.000Z',
  resolutionCode: 'snoozed'
});

export const UNKNOWN_TYPE_REMINDER = invented({
  id: reminderId(905),
  type: 'pestCheck'
});

export const UNKNOWN_STATUS_REMINDER = invented({
  id: reminderId(906),
  status: 'archived'
});

export const UNKNOWN_SCOPE_REMINDER = invented({
  id: reminderId(907),
  scope: 'location'
});

export const UNKNOWN_VALUE_REMINDERS: readonly Reminder[] = [
  UNKNOWN_CAUSE_KIND_REMINDER,
  UNKNOWN_OUTLOOK_ENTRY_REMINDER,
  UNKNOWN_DEFERRAL_REASON_REMINDER,
  UNKNOWN_RESOLUTION_CODE_REMINDER,
  UNKNOWN_TYPE_REMINDER,
  UNKNOWN_STATUS_REMINDER,
  UNKNOWN_SCOPE_REMINDER
];
