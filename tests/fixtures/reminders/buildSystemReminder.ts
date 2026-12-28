import type {
  Reminder,
  ReminderCause,
  ReminderDeferral,
  ReminderResolutionCode
} from '../../../src/types/Reminder/Reminder';
import { buildReminder } from './buildReminder';

export type SystemCauseVariant = 'emergenceWindow' | 'weatherRisk' | 'followUp';

export const PREVIOUS_REMINDER_ID = '9e8d7c6b-5a49-4382-9170-6f5e4d3c2b1a';

export const SYSTEM_ANOMALY_SLUG = 'mildiu';

const CAUSES: Record<SystemCauseVariant, ReminderCause> = {
  emergenceWindow: { kind: 'anomalyRisk', outlookEntry: 'emergenceWindow' },
  weatherRisk: { kind: 'anomalyRisk', outlookEntry: 'weatherRisk' },
  followUp: { kind: 'followUp', previousReminderId: PREVIOUS_REMINDER_ID }
};

export interface SystemReminderOptions {
  readonly deferral?: ReminderDeferral;
  readonly resolutionCode?: ReminderResolutionCode;
  readonly overrides?: Partial<Reminder>;
}

function closingFields(
  resolutionCode?: ReminderResolutionCode
): Partial<Reminder> {
  if (!resolutionCode) return {};
  return {
    status: resolutionCode === 'actionLogged' ? 'completed' : 'dismissed',
    resolvedAt: '2026-12-09T06:00:00.000Z',
    resolutionCode
  };
}

function anomalyFields(variant: SystemCauseVariant): Partial<Reminder> {
  if (variant === 'followUp') return {};
  return { type: 'treatment', anomalySlug: SYSTEM_ANOMALY_SLUG };
}

export function buildSystemReminder(
  variant: SystemCauseVariant = 'weatherRisk',
  options: SystemReminderOptions = {}
): Reminder {
  return buildReminder({
    origin: 'system',
    metadata: {
      createdAt: new Date('2026-12-01T10:00:00.000Z'),
      createdBy: 'system',
      updatedAt: new Date('2026-12-01T10:00:00.000Z'),
      updatedBy: 'system'
    },
    cause: CAUSES[variant],
    ...anomalyFields(variant),
    ...(options.deferral ? { deferral: options.deferral } : {}),
    ...closingFields(options.resolutionCode),
    ...options.overrides
  });
}
