import type { PaginatedResponse } from '../api';
import type { LocationPermission } from '../Location/Location';
import type { Metadata } from '../Metadata';

export const REMINDER_SCOPES = {
  bed: 'bed',
  crops: 'crops'
} as const;

export type ReminderScope =
  (typeof REMINDER_SCOPES)[keyof typeof REMINDER_SCOPES];

export const REMINDER_TYPES = {
  watering: 'watering',
  fertilization: 'fertilization',
  pruning: 'pruning',
  treatment: 'treatment',
  rotation: 'rotation',
  harvest: 'harvest',
  transplant: 'transplant',
  weeding: 'weeding',
  mulching: 'mulching',
  staking: 'staking',
  soilPreparation: 'soilPreparation',
  thinning: 'thinning',
  prickingOut: 'prickingOut',
  sowing: 'sowing'
} as const;

export type ReminderType = (typeof REMINDER_TYPES)[keyof typeof REMINDER_TYPES];

export const REMINDER_STATUSES = {
  pending: 'pending',
  completed: 'completed',
  dismissed: 'dismissed'
} as const;

export type ReminderStatus =
  (typeof REMINDER_STATUSES)[keyof typeof REMINDER_STATUSES];

export const REMINDER_ORIGINS = {
  user: 'user',
  system: 'system'
} as const;

export type ReminderOrigin =
  (typeof REMINDER_ORIGINS)[keyof typeof REMINDER_ORIGINS];

export type ReminderOutlookEntry = 'emergenceWindow' | 'weatherRisk';

export interface ReminderAnomalyRiskCause {
  readonly kind: 'anomalyRisk';
  readonly outlookEntry: ReminderOutlookEntry;
}

export interface ReminderFollowUpCause {
  readonly kind: 'followUp';
  readonly previousReminderId: string;
}

export type ReminderCause = ReminderAnomalyRiskCause | ReminderFollowUpCause;

export type ReminderDeferralReason = 'rain';

export interface ReminderDeferral {
  readonly originalDate: string;
  readonly reason: ReminderDeferralReason;
}

export type ReminderResolutionCode =
  | 'actionLogged'
  | 'anomalyRecovered'
  | 'instanceRemoved'
  | 'bedRemoved'
  | 'bedEmptied'
  | 'riskSubsided';

export interface Reminder {
  readonly id: string;
  readonly userId: string;
  readonly scope: ReminderScope;
  readonly bedId: string;
  readonly plantInstanceIds?: readonly string[];
  readonly type: ReminderType;
  readonly scheduledDate: string;
  readonly status: ReminderStatus;
  readonly resolvedAt?: string;
  readonly dismissedReason?: string;
  readonly notes?: string;
  readonly origin: ReminderOrigin;
  readonly anomalySlug?: string;
  readonly cause?: ReminderCause;
  readonly deferral?: ReminderDeferral;
  readonly resolutionCode?: ReminderResolutionCode;
  readonly metadata: Metadata;
  readonly version: number;
  readonly permission?: LocationPermission;
  readonly locationId?: string;
}

export interface CreateReminderRequest {
  readonly id: string;
  readonly scope: ReminderScope;
  readonly bedId: string;
  readonly plantInstanceIds?: readonly string[];
  readonly type: ReminderType;
  readonly scheduledDate: string;
  readonly notes?: string;
}

export interface UpdateReminderRequest {
  readonly status?: ReminderStatus;
  readonly dismissedReason?: string | null;
  readonly scheduledDate?: string;
  readonly type?: ReminderType;
  readonly notes?: string | null;
}

export type ReminderListPage = PaginatedResponse<Reminder>;
