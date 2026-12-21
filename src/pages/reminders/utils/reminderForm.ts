import { isCalendarDate } from '../../../shared/utils/calendarDay';
import type {
  CreateReminderRequest,
  ReminderType,
  UpdateReminderRequest
} from '../../../types/Reminder/Reminder';
import { isReminderType } from '../../../types/Reminder/reminderValues';
import type { CropGroup } from '../../../shared/utils/gardenLookup';
import type { ReminderView } from './reminderView';

export const REMINDER_NOTES_MAX_LENGTH = 1000;

export type ReminderTargetKind = 'bed' | 'crop' | 'plant' | 'selection';

export type ReminderTargetChoice = Exclude<ReminderTargetKind, 'selection'>;

export const REMINDER_TARGET_CHOICES = [
  'bed',
  'crop',
  'plant'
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

export type ReminderFormField =
  | 'scope'
  | 'bedId'
  | 'cropKey'
  | 'plantInstanceId'
  | 'type'
  | 'scheduledDate'
  | 'notes';

export type ReminderFieldError =
  'required' | 'invalidDate' | 'notesTooLong' | { readonly server: string };

export type ReminderFormErrors = Partial<
  Record<ReminderFormField, ReminderFieldError>
>;

export type ReminderFormMode =
  | {
      readonly kind: 'create';
      readonly id: string;
      readonly cropGroups: readonly CropGroup[];
    }
  | { readonly kind: 'edit'; readonly view: ReminderView };

export type ReminderFormResult =
  | { readonly ok: false; readonly errors: ReminderFormErrors }
  | {
      readonly ok: true;
      readonly kind: 'create';
      readonly request: CreateReminderRequest;
    }
  | {
      readonly ok: true;
      readonly kind: 'edit';
      readonly request: UpdateReminderRequest;
    }
  | { readonly ok: true; readonly kind: 'unchanged' };

const NO_IDS: readonly string[] = [];

export function initialReminderFormValues(
  today: string,
  selection?: ReminderSelectionTarget
): ReminderFormValues {
  return {
    target: selection ? 'selection' : 'bed',
    bedId: selection?.bedId ?? '',
    cropKey: '',
    plantInstanceId: '',
    selectedIds: selection?.plantInstanceIds ?? NO_IDS,
    type: '',
    scheduledDate: today,
    notes: ''
  };
}

export function reminderFormValuesFromView(
  view: ReminderView
): ReminderFormValues {
  return {
    target: view.scope === 'crops' ? 'selection' : 'bed',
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

export function withTarget(
  values: ReminderFormValues,
  target: ReminderTargetChoice
): ReminderFormValues {
  return { ...values, target, plantInstanceId: '' };
}

export function withCrop(
  values: ReminderFormValues,
  cropKey: string
): ReminderFormValues {
  return { ...values, cropKey, plantInstanceId: '' };
}

export function cropErrorField(target: ReminderTargetKind): ReminderFormField {
  return target === 'plant' ? 'plantInstanceId' : 'cropKey';
}

function findGroup(
  groups: readonly CropGroup[],
  cropKey: string
): CropGroup | undefined {
  return groups.find((group) => group.key === cropKey);
}

function dateError(value: string): ReminderFieldError | undefined {
  if (value === '') return 'required';
  return isCalendarDate(value) ? undefined : 'invalidDate';
}

function notesError(value: string): ReminderFieldError | undefined {
  return value.trim().length > REMINDER_NOTES_MAX_LENGTH
    ? 'notesTooLong'
    : undefined;
}

function targetErrors(
  values: ReminderFormValues,
  groups: readonly CropGroup[]
): ReminderFormErrors {
  if (values.target !== 'crop' && values.target !== 'plant') return {};
  const group = findGroup(groups, values.cropKey);
  if (!group) return { cropKey: 'required' };
  const hasPlant = group.crops.some(
    (crop) => crop.id === values.plantInstanceId
  );
  return values.target === 'plant' && !hasPlant
    ? { plantInstanceId: 'required' }
    : {};
}

function createErrors(
  values: ReminderFormValues,
  groups: readonly CropGroup[]
): ReminderFormErrors {
  return {
    bedId: values.bedId === '' ? 'required' : undefined,
    ...targetErrors(values, groups),
    type: values.type === '' ? 'required' : undefined,
    scheduledDate: dateError(values.scheduledDate),
    notes: notesError(values.notes)
  };
}

function editErrors(
  values: ReminderFormValues,
  view: ReminderView
): ReminderFormErrors {
  const keepsUnknownType = values.type === '' && !isReminderType(view.type);
  const needsType =
    values.type === '' && !keepsUnknownType && !view.isTypeLocked;
  return {
    type: needsType ? 'required' : undefined,
    scheduledDate: dateError(values.scheduledDate),
    notes: notesError(values.notes)
  };
}

function compact(errors: ReminderFormErrors): ReminderFormErrors {
  return Object.fromEntries(
    Object.entries(errors).filter(([, error]) => error !== undefined)
  );
}

export type CompleteReminderFormValues = ReminderFormValues & {
  readonly type: ReminderType;
};

function targetCropIds(
  values: ReminderFormValues,
  groups: readonly CropGroup[]
): readonly string[] | undefined {
  switch (values.target) {
    case 'bed':
      return undefined;
    case 'selection':
      return values.selectedIds;
    case 'plant':
      return [values.plantInstanceId];
    case 'crop':
      return (
        findGroup(groups, values.cropKey)?.crops.map((crop) => crop.id) ??
        NO_IDS
      );
  }
}

export function toCreateRequest(
  values: CompleteReminderFormValues,
  id: string,
  groups: readonly CropGroup[]
): CreateReminderRequest {
  const notes = values.notes.trim();
  const plantInstanceIds = targetCropIds(values, groups);
  const hasCrops = Boolean(plantInstanceIds && plantInstanceIds.length > 0);
  return {
    id,
    scope: hasCrops ? 'crops' : 'bed',
    bedId: values.bedId,
    ...(hasCrops && plantInstanceIds ? { plantInstanceIds } : {}),
    type: values.type,
    scheduledDate: values.scheduledDate,
    ...(notes ? { notes } : {})
  };
}

function changedNotes(
  values: ReminderFormValues,
  view: ReminderView
): UpdateReminderRequest {
  const notes = values.notes.trim();
  if (notes === (view.notes ?? '')) return {};
  return { notes: notes === '' ? null : notes };
}

function changedType(
  values: ReminderFormValues,
  view: ReminderView
): UpdateReminderRequest {
  if (view.isTypeLocked || values.type === '' || values.type === view.type) {
    return {};
  }
  return { type: values.type };
}

export function toUpdateRequest(
  values: ReminderFormValues,
  view: ReminderView
): UpdateReminderRequest {
  return {
    ...(values.scheduledDate !== view.scheduledDate
      ? { scheduledDate: values.scheduledDate }
      : {}),
    ...changedType(values, view),
    ...changedNotes(values, view)
  };
}

export function validateReminderForm(
  values: ReminderFormValues,
  mode: ReminderFormMode
): ReminderFormResult {
  const errors = compact(
    mode.kind === 'create'
      ? createErrors(values, mode.cropGroups)
      : editErrors(values, mode.view)
  );
  if (Object.keys(errors).length > 0) return { ok: false, errors };
  if (mode.kind === 'create') {
    const { type } = values;
    if (type === '') return { ok: false, errors: { type: 'required' } };
    return {
      ok: true,
      kind: 'create',
      request: toCreateRequest({ ...values, type }, mode.id, mode.cropGroups)
    };
  }
  const request = toUpdateRequest(values, mode.view);
  if (Object.keys(request).length === 0) return { ok: true, kind: 'unchanged' };
  return { ok: true, kind: 'edit', request };
}

export const DISMISS_REASON_MAX_LENGTH = 200;

export type DismissReasonResult =
  | { readonly ok: true; readonly reason: string | undefined }
  | { readonly ok: false; readonly error: 'reasonTooLong' };

export function validateDismissReason(text: string): DismissReasonResult {
  const trimmed = text.trim();
  if (trimmed.length === 0) return { ok: true, reason: undefined };
  if (trimmed.length > DISMISS_REASON_MAX_LENGTH) {
    return { ok: false, error: 'reasonTooLong' };
  }
  return { ok: true, reason: trimmed };
}

export type ReminderStatusAction = 'complete' | 'dismiss' | 'reopen';

export function toStatusRequest(
  action: ReminderStatusAction,
  reason?: string
): UpdateReminderRequest {
  if (action === 'complete') return { status: 'completed' };
  if (action === 'dismiss') {
    return reason
      ? { status: 'dismissed', dismissedReason: reason }
      : { status: 'dismissed' };
  }
  return { status: 'pending' };
}
