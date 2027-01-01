import { ApiError } from '../../../shared/errors/ApiError';
import { PreconditionFailedError } from '../../../shared/errors/PreconditionFailedError';
import type { ReminderFormField } from './reminderForm';

export const REMINDER_WRITES = {
  create: 'create',
  update: 'update',
  delete: 'delete'
} as const;

export type ReminderWrite =
  (typeof REMINDER_WRITES)[keyof typeof REMINDER_WRITES];

export interface ReminderWriteOperation {
  readonly kind: ReminderWrite;
}

export const REMINDER_WRITE_FAILURES = {
  conflictVersion: 'conflictVersion',
  notFound: 'notFound',
  forbidden: 'forbidden',
  gardenMissing: 'gardenMissing',
  cropInOtherBed: 'cropInOtherBed',
  cropNotAlive: 'cropNotAlive',
  duplicateId: 'duplicateId',
  typeLocked: 'typeLocked',
  fieldErrors: 'fieldErrors',
  unexpected: 'unexpected'
} as const;

export type ReminderWriteFailure =
  | { readonly kind: typeof REMINDER_WRITE_FAILURES.conflictVersion }
  | { readonly kind: typeof REMINDER_WRITE_FAILURES.notFound }
  | { readonly kind: typeof REMINDER_WRITE_FAILURES.forbidden }
  | { readonly kind: typeof REMINDER_WRITE_FAILURES.gardenMissing }
  | { readonly kind: typeof REMINDER_WRITE_FAILURES.cropInOtherBed }
  | { readonly kind: typeof REMINDER_WRITE_FAILURES.cropNotAlive }
  | { readonly kind: typeof REMINDER_WRITE_FAILURES.duplicateId }
  | { readonly kind: typeof REMINDER_WRITE_FAILURES.typeLocked }
  | {
      readonly kind: typeof REMINDER_WRITE_FAILURES.fieldErrors;
      readonly errors: Partial<
        Record<ReminderFormField | 'dismissedReason', string>
      >;
    }
  | {
      readonly kind: typeof REMINDER_WRITE_FAILURES.unexpected;
      readonly error: unknown;
    };

const REFUSED_CROP_KEY = /^plantInstanceIds\.\d+$/;

function refusesCrops(errors: Record<string, string> | undefined): boolean {
  return Object.keys(errors ?? {}).some((key) => REFUSED_CROP_KEY.test(key));
}

function mapCreateError(error: ApiError): ReminderWriteFailure {
  const { status, errors } = error;
  if (status === 400 && refusesCrops(errors)) {
    return { kind: REMINDER_WRITE_FAILURES.cropInOtherBed };
  }
  if (status === 400 && errors && Object.keys(errors).length > 0) {
    return {
      kind: REMINDER_WRITE_FAILURES.fieldErrors,
      errors: errors as Partial<Record<ReminderFormField, string>>
    };
  }
  if (status === 404) return { kind: REMINDER_WRITE_FAILURES.gardenMissing };
  if (status === 409) {
    return refusesCrops(errors)
      ? { kind: REMINDER_WRITE_FAILURES.cropNotAlive }
      : { kind: REMINDER_WRITE_FAILURES.duplicateId };
  }
  return { kind: REMINDER_WRITE_FAILURES.unexpected, error };
}

function mapUpdateError(error: ApiError): ReminderWriteFailure {
  const { status, errors } = error;
  if (status === 400 && errors && Object.keys(errors).length > 0) {
    return {
      kind: REMINDER_WRITE_FAILURES.fieldErrors,
      errors: errors as Partial<
        Record<ReminderFormField | 'dismissedReason', string>
      >
    };
  }
  if (status === 403) return { kind: REMINDER_WRITE_FAILURES.forbidden };
  if (status === 404) return { kind: REMINDER_WRITE_FAILURES.notFound };
  if (status === 409) return { kind: REMINDER_WRITE_FAILURES.typeLocked };
  return { kind: REMINDER_WRITE_FAILURES.unexpected, error };
}

function mapDeleteError(error: ApiError): ReminderWriteFailure {
  if (error.status === 404) return { kind: REMINDER_WRITE_FAILURES.notFound };
  return { kind: REMINDER_WRITE_FAILURES.unexpected, error };
}

export function mapReminderWriteError(
  error: unknown,
  operation: ReminderWriteOperation
): ReminderWriteFailure {
  if (
    error instanceof PreconditionFailedError ||
    (error instanceof ApiError && error.status === 412)
  ) {
    return { kind: REMINDER_WRITE_FAILURES.conflictVersion };
  }

  if (!(error instanceof ApiError)) {
    return { kind: REMINDER_WRITE_FAILURES.unexpected, error };
  }

  switch (operation.kind) {
    case REMINDER_WRITES.create:
      return mapCreateError(error);
    case REMINDER_WRITES.update:
      return mapUpdateError(error);
    case REMINDER_WRITES.delete:
      return mapDeleteError(error);
  }
}
