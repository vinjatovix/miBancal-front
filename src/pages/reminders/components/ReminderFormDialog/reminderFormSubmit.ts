import { t } from '../../../../i18n/core/t';
import type { I18nKey } from '../../../../i18n/core/types';
import type {
  CreateReminderRequest,
  Reminder
} from '../../../../types/Reminder/Reminder';
import {
  cropErrorField,
  type ReminderFormErrors,
  type ReminderFormField
} from '../../utils/reminderForm';
import type { ReminderTargetKind } from '../../utils/reminderFormValues';
import {
  mapReminderWriteError,
  REMINDER_WRITE_FAILURES,
  REMINDER_WRITES,
  type ReminderWriteFailure
} from '../../utils/reminderWriteErrors';

interface CreateSubmitOptions {
  readonly target: ReminderTargetKind;
  readonly request: CreateReminderRequest;
  readonly create: (request: CreateReminderRequest) => Promise<Reminder>;
  readonly setErrors: (errors: ReminderFormErrors) => void;
  readonly setFocusRequest: (fn: (count: number) => number) => void;
  readonly showErrorToast: (message: string) => void;
  readonly onGardenChanged?: () => void;
}

type CropRefusal =
  | typeof REMINDER_WRITE_FAILURES.cropInOtherBed
  | typeof REMINDER_WRITE_FAILURES.cropNotAlive;

const CROP_REFUSAL_KEYS: Record<
  CropRefusal,
  { readonly plant: I18nKey; readonly crops: I18nKey }
> = {
  [REMINDER_WRITE_FAILURES.cropInOtherBed]: {
    plant: 'reminder.form.errors.plantInOtherBed',
    crops: 'reminder.form.errors.cropInOtherBed'
  },
  [REMINDER_WRITE_FAILURES.cropNotAlive]: {
    plant: 'reminder.form.errors.plantNotAlive',
    crops: 'reminder.form.errors.cropNotAlive'
  }
};

function cropRefusalText(
  refusal: CropRefusal,
  target: ReminderTargetKind
): string {
  const keys = CROP_REFUSAL_KEYS[refusal];
  return t(target === 'plant' ? keys.plant : keys.crops);
}

function serverFieldErrors(
  errors: Partial<Record<string, string>>,
  target: ReminderTargetKind
): ReminderFormErrors {
  const mapped: ReminderFormErrors = {};
  for (const [key, message] of Object.entries(errors)) {
    if (!message) continue;
    const field = key.startsWith('plantInstanceIds')
      ? cropErrorField(target)
      : (key as ReminderFormField);
    mapped[field] = { server: message };
  }
  return mapped;
}

function handleCreateFailure(
  failure: ReminderWriteFailure,
  options: CreateSubmitOptions
): boolean {
  const { target, setErrors, setFocusRequest, showErrorToast } = options;
  if (
    failure.kind === REMINDER_WRITE_FAILURES.cropInOtherBed ||
    failure.kind === REMINDER_WRITE_FAILURES.cropNotAlive
  ) {
    setErrors({
      [cropErrorField(target)]: {
        server: cropRefusalText(failure.kind, target)
      }
    });
    setFocusRequest((count) => count + 1);
    options.onGardenChanged?.();
    return true;
  }
  if (failure.kind === REMINDER_WRITE_FAILURES.gardenMissing) {
    showErrorToast(t('reminder.errors.gardenMissing'));
    options.onGardenChanged?.();
    return true;
  }
  if (failure.kind === REMINDER_WRITE_FAILURES.fieldErrors) {
    setErrors(serverFieldErrors(failure.errors, target));
    setFocusRequest((count) => count + 1);
    return true;
  }
  return false;
}

export async function submitReminderCreate(
  options: CreateSubmitOptions
): Promise<Reminder | undefined> {
  const { request, create } = options;
  try {
    return await create(request);
  } catch (error) {
    const failure = mapReminderWriteError(error, {
      kind: REMINDER_WRITES.create
    });
    if (failure.kind === REMINDER_WRITE_FAILURES.duplicateId) {
      return await create({ ...request, id: crypto.randomUUID() });
    }
    if (handleCreateFailure(failure, options)) return undefined;
    throw error;
  }
}

export function handleReminderEditError(
  error: unknown,
  onClose: () => void,
  showErrorToast: (error: unknown, fallbackMessage?: string) => void
): void {
  const failure = mapReminderWriteError(error, {
    kind: REMINDER_WRITES.update
  });
  if (failure.kind === REMINDER_WRITE_FAILURES.notFound) {
    showErrorToast(t('reminder.errors.notFound'));
    onClose();
    return;
  }
  if (failure.kind === REMINDER_WRITE_FAILURES.forbidden) {
    showErrorToast(t('reminder.errors.updateForbidden'));
    onClose();
    return;
  }
  if (failure.kind === REMINDER_WRITE_FAILURES.conflictVersion) {
    showErrorToast(t('reminder.errors.conflictVersion'));
    onClose();
    return;
  }
  if (failure.kind === REMINDER_WRITE_FAILURES.typeLocked) {
    showErrorToast(t('reminder.errors.typeLocked'));
    return;
  }
  showErrorToast(error, t('reminder.toast.saveError'));
}
