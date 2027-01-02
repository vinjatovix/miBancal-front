import {
  REMINDER_TYPES,
  type ReminderType
} from '../../../types/Reminder/Reminder';
import type { CompletedWork } from '../../../types/Reminder/ReminderCompletion';

type ReminderTypeView = ReminderType | 'unknown';

export const COMPLETION_WAYS = {
  oneTap: 'oneTap',
  asks: 'asks',
  onPlan: 'onPlan',
  closesOnly: 'closesOnly'
} as const;

export type CompletionWay =
  (typeof COMPLETION_WAYS)[keyof typeof COMPLETION_WAYS];

export type OneTapType = Exclude<
  CompletedWork['type'],
  'harvest' | 'fertilization' | 'treatment'
>;

const WAY_OF_TYPE: Readonly<Record<ReminderTypeView, CompletionWay>> = {
  [REMINDER_TYPES.watering]: COMPLETION_WAYS.oneTap,
  [REMINDER_TYPES.pruning]: COMPLETION_WAYS.oneTap,
  [REMINDER_TYPES.weeding]: COMPLETION_WAYS.oneTap,
  [REMINDER_TYPES.staking]: COMPLETION_WAYS.oneTap,
  [REMINDER_TYPES.mulching]: COMPLETION_WAYS.oneTap,
  [REMINDER_TYPES.soilPreparation]: COMPLETION_WAYS.oneTap,
  [REMINDER_TYPES.harvest]: COMPLETION_WAYS.asks,
  [REMINDER_TYPES.fertilization]: COMPLETION_WAYS.asks,
  [REMINDER_TYPES.treatment]: COMPLETION_WAYS.asks,
  [REMINDER_TYPES.transplant]: COMPLETION_WAYS.onPlan,
  [REMINDER_TYPES.sowing]: COMPLETION_WAYS.onPlan,
  [REMINDER_TYPES.prickingOut]: COMPLETION_WAYS.onPlan,
  [REMINDER_TYPES.thinning]: COMPLETION_WAYS.onPlan,
  [REMINDER_TYPES.rotation]: COMPLETION_WAYS.closesOnly,
  unknown: COMPLETION_WAYS.closesOnly
};

export function completionWayOf(type: ReminderTypeView): CompletionWay {
  return WAY_OF_TYPE[type];
}

export function isOneTap(type: ReminderTypeView): type is OneTapType {
  return completionWayOf(type) === COMPLETION_WAYS.oneTap;
}

export function recordsWork(
  type: ReminderTypeView
): type is CompletedWork['type'] {
  const way = completionWayOf(type);
  return way === COMPLETION_WAYS.oneTap || way === COMPLETION_WAYS.asks;
}
