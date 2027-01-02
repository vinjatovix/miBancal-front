import { sharedBadge } from '../../../shared/utils/gardenSharing';
import {
  LOCATION_PERMISSIONS,
  type Location
} from '../../../types/Location/Location';
import type {
  Reminder,
  ReminderCause,
  ReminderDeferral,
  ReminderDeferralReason,
  ReminderOutlookEntry,
  ReminderResolutionCode,
  ReminderScope,
  ReminderStatus,
  ReminderType
} from '../../../types/Reminder/Reminder';
import {
  isReminderDeferralReason,
  isReminderOutlookEntry,
  isReminderResolutionCode,
  isReminderScope,
  isReminderStatus,
  isReminderType
} from '../../../types/Reminder/reminderValues';
import { recordsWork } from './completionWays';
import { reminderAuthors } from './reminderAuthors';

export type Known<T> = T | 'unknown';

export type CauseView =
  | {
      readonly kind: 'anomalyRisk';
      readonly outlookEntry: Known<ReminderOutlookEntry>;
    }
  | { readonly kind: 'followUp' }
  | { readonly kind: 'unknown' };

export interface DeferralView {
  readonly originalDate: string;
  readonly reason: Known<ReminderDeferralReason>;
}

export interface ReminderView {
  readonly id: string;
  readonly bedId: string;
  readonly plantInstanceIds: readonly string[];
  readonly scheduledDate: string;
  readonly notes?: string;
  readonly version: number;
  readonly scope: Known<ReminderScope>;
  readonly type: Known<ReminderType>;
  readonly status: Known<ReminderStatus>;
  readonly resolvedAt?: string;
  readonly dismissedReason?: string;
  readonly isSystemMade: boolean;
  readonly anomalySlug?: string;
  readonly cause?: CauseView;
  readonly deferral?: DeferralView;
  readonly resolutionCode?: Known<ReminderResolutionCode>;
  readonly isTypeLocked: boolean;
  readonly source: Reminder;
  readonly sharingBadge?: string;
  readonly locationName?: string;
  readonly creator?: string;
  readonly closer?: string;
  readonly canDelete?: boolean;
}

export type ReminderAction =
  | 'complete'
  | 'alreadyLogged'
  | 'dismiss'
  | 'correct'
  | 'reopen'
  | 'edit'
  | 'delete';

const NO_CROP_IDS: readonly string[] = [];

function known<T extends string>(
  value: string,
  guard: (candidate: string) => candidate is T
): Known<T> {
  return guard(value) ? value : 'unknown';
}

function toCauseView(cause: ReminderCause): CauseView {
  switch (cause.kind) {
    case 'followUp':
      return { kind: 'followUp' };
    case 'anomalyRisk':
      return {
        kind: 'anomalyRisk',
        outlookEntry: known(cause.outlookEntry, isReminderOutlookEntry)
      };
    default:
      return { kind: 'unknown' };
  }
}

function toDeferralView(deferral: ReminderDeferral): DeferralView {
  return {
    originalDate: deferral.originalDate,
    reason: known(deferral.reason, isReminderDeferralReason)
  };
}

export function toReminderView(
  reminder: Reminder,
  locationsById?: ReadonlyMap<string, Location>,
  currentUsername?: string
): ReminderView {
  const isSystemMade = reminder.origin === 'system';
  const isShared = reminder.permission === LOCATION_PERMISSIONS.editor;
  const location = reminder.locationId
    ? locationsById?.get(reminder.locationId)
    : undefined;
  const sharingBadge = isShared
    ? sharedBadge(location?.ownerUsername)
    : undefined;
  const { creator, closer } = reminderAuthors(reminder, currentUsername);
  const canDelete = isShared
    ? Boolean(
        currentUsername &&
        reminder.origin === 'user' &&
        reminder.metadata.createdBy === currentUsername
      )
    : true;

  return {
    id: reminder.id,
    bedId: reminder.bedId,
    plantInstanceIds: reminder.plantInstanceIds ?? NO_CROP_IDS,
    scheduledDate: reminder.scheduledDate,
    notes: reminder.notes,
    version: reminder.version,
    scope: known(reminder.scope, isReminderScope),
    type: known(reminder.type, isReminderType),
    status: known(reminder.status, isReminderStatus),
    resolvedAt: reminder.resolvedAt,
    dismissedReason: reminder.dismissedReason,
    isSystemMade,
    anomalySlug: reminder.anomalySlug,
    cause: reminder.cause && toCauseView(reminder.cause),
    deferral: reminder.deferral && toDeferralView(reminder.deferral),
    resolutionCode:
      reminder.resolutionCode &&
      known(reminder.resolutionCode, isReminderResolutionCode),
    isTypeLocked: isSystemMade || reminder.anomalySlug !== undefined,
    source: reminder,
    sharingBadge,
    locationName: location?.name,
    creator,
    closer,
    canDelete
  };
}

const ACTIONS_BY_STATUS: Record<
  Known<ReminderStatus>,
  readonly ReminderAction[]
> = {
  pending: ['complete', 'alreadyLogged', 'dismiss', 'edit', 'delete'],
  completed: ['correct', 'reopen', 'delete'],
  dismissed: ['reopen', 'delete'],
  unknown: ['delete']
};

export function availableReminderActions(
  view: ReminderView
): readonly ReminderAction[] {
  return ACTIONS_BY_STATUS[view.status].filter((action) => {
    if (action === 'delete') return view.canDelete !== false;
    if (action === 'correct')
      return recordsWork(view.type) && view.resolutionCode === undefined;
    return action !== 'alreadyLogged' || recordsWork(view.type);
  });
}
