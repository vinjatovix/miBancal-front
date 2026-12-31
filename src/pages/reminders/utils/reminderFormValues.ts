import {
  REMINDER_SCOPES,
  REMINDER_TYPES,
  type ReminderType
} from '../../../types/Reminder/Reminder';
import { isReminderType } from '../../../types/Reminder/reminderValues';
import type { ReminderView } from './reminderView';

export const REMINDER_TARGETS = {
  bed: 'bed',
  crop: 'crop',
  plant: 'plant',
  selection: 'selection'
} as const;

export type ReminderTargetKind =
  (typeof REMINDER_TARGETS)[keyof typeof REMINDER_TARGETS];

export type ReminderTargetChoice = Exclude<
  ReminderTargetKind,
  typeof REMINDER_TARGETS.selection
>;

export const REMINDER_TARGET_CHOICES = [
  REMINDER_TARGETS.bed,
  REMINDER_TARGETS.crop,
  REMINDER_TARGETS.plant
] as const satisfies readonly ReminderTargetChoice[];

export interface ReminderSelectionTarget {
  readonly bedId: string;
  readonly bedName?: string;
  readonly plantInstanceIds: readonly string[];
  readonly plantNames: readonly string[];
  readonly skippedCount: number;
}

export interface ReminderFormValues {
  readonly target: ReminderTargetKind;
  readonly bedId: string;
  readonly cropKey: string;
  readonly plantInstanceId: string;
  readonly selectedIds: readonly string[];
  readonly type: ReminderType | '';
  readonly scheduledDate: string;
  readonly notes: string;
}

export function initialReminderFormValues(
  today: string,
  selection?: ReminderSelectionTarget
): ReminderFormValues {
  return {
    target: selection ? REMINDER_TARGETS.selection : REMINDER_TARGETS.bed,
    bedId: selection?.bedId ?? '',
    cropKey: '',
    plantInstanceId: '',
    selectedIds: selection?.plantInstanceIds ?? [],
    type: '',
    scheduledDate: today,
    notes: ''
  };
}

export function reminderFormValuesFromView(
  view: ReminderView
): ReminderFormValues {
  return {
    target:
      view.scope === REMINDER_SCOPES.crops
        ? REMINDER_TARGETS.selection
        : REMINDER_TARGETS.bed,
    bedId: view.bedId,
    cropKey: '',
    plantInstanceId: '',
    selectedIds: view.plantInstanceIds,
    type: isReminderType(view.type) ? view.type : '',
    scheduledDate: view.scheduledDate,
    notes: view.notes ?? ''
  };
}

export function withBed(
  values: ReminderFormValues,
  bedId: string
): ReminderFormValues {
  return { ...values, bedId, cropKey: '', plantInstanceId: '' };
}

export function reminderTypesFor(
  target: ReminderTargetKind
): readonly ReminderType[] {
  const types = Object.values(REMINDER_TYPES);
  return target === REMINDER_TARGETS.bed
    ? types
    : types.filter((type) => type !== REMINDER_TYPES.sowing);
}

export function withTarget(
  values: ReminderFormValues,
  target: ReminderTargetChoice
): ReminderFormValues {
  return {
    ...values,
    target,
    plantInstanceId: '',
    type: reminderTypesFor(target).find((type) => type === values.type) ?? ''
  };
}

export function withCrop(
  values: ReminderFormValues,
  cropKey: string
): ReminderFormValues {
  return { ...values, cropKey, plantInstanceId: '' };
}
