import type {
  ReminderDeferralReason,
  ReminderOutlookEntry,
  ReminderResolutionCode,
  ReminderScope,
  ReminderStatus,
  ReminderType
} from './Reminder';

export const REMINDER_TYPES = [
  'watering',
  'fertilization',
  'pruning',
  'treatment',
  'rotation',
  'harvest',
  'transplant'
] as const satisfies readonly ReminderType[];

export const REMINDER_STATUSES = [
  'pending',
  'completed',
  'dismissed'
] as const satisfies readonly ReminderStatus[];

export const REMINDER_SCOPES = [
  'bed',
  'crops'
] as const satisfies readonly ReminderScope[];

export const REMINDER_OUTLOOK_ENTRIES = [
  'emergenceWindow',
  'weatherRisk'
] as const satisfies readonly ReminderOutlookEntry[];

export const REMINDER_DEFERRAL_REASONS = [
  'rain'
] as const satisfies readonly ReminderDeferralReason[];

export const REMINDER_RESOLUTION_CODES = [
  'actionLogged',
  'anomalyRecovered',
  'instanceRemoved',
  'bedRemoved',
  'bedEmptied',
  'riskSubsided'
] as const satisfies readonly ReminderResolutionCode[];

function includes<T extends string>(
  values: readonly T[],
  value: string
): value is T {
  return (values as readonly string[]).includes(value);
}

export function isReminderType(value: string): value is ReminderType {
  return includes(REMINDER_TYPES, value);
}

export function isReminderStatus(value: string): value is ReminderStatus {
  return includes(REMINDER_STATUSES, value);
}

export function isReminderScope(value: string): value is ReminderScope {
  return includes(REMINDER_SCOPES, value);
}

export function isReminderOutlookEntry(
  value: string
): value is ReminderOutlookEntry {
  return includes(REMINDER_OUTLOOK_ENTRIES, value);
}

export function isReminderDeferralReason(
  value: string
): value is ReminderDeferralReason {
  return includes(REMINDER_DEFERRAL_REASONS, value);
}

export function isReminderResolutionCode(
  value: string
): value is ReminderResolutionCode {
  return includes(REMINDER_RESOLUTION_CODES, value);
}
