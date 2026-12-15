import { ApiError } from '../../../shared/errors/ApiError';
import { PreconditionFailedError } from '../../../shared/errors/PreconditionFailedError';
import type { ReminderFormField } from './reminderForm';

export type ReminderWriteOperation =
  | { readonly kind: 'create' }
  | { readonly kind: 'update' }
  | { readonly kind: 'delete' };

export type ReminderWriteFailure =
  | { readonly kind: 'conflictVersion' }
  | { readonly kind: 'notFound' }
  | { readonly kind: 'gardenMissing' }
  | { readonly kind: 'cropInOtherBed' }
  | { readonly kind: 'cropNotAlive' }
  | { readonly kind: 'duplicateId' }
  | { readonly kind: 'typeLocked' }
  | {
      readonly kind: 'fieldErrors';
      readonly errors: Partial<
        Record<ReminderFormField | 'dismissedReason', string>
      >;
    }
  | { readonly kind: 'unexpected'; readonly error: unknown };

const REFUSED_CROP_KEY = /^plantInstanceIds\.\d+$/;

function refusesCrops(errors: Record<string, string> | undefined): boolean {
  return Object.keys(errors ?? {}).some((key) => REFUSED_CROP_KEY.test(key));
}

function mapCreateError(error: ApiError): ReminderWriteFailure {
  const { status, errors } = error;
  if (status === 400 && refusesCrops(errors)) {
    return { kind: 'cropInOtherBed' };
  }
  if (status === 400 && errors && Object.keys(errors).length > 0) {
    return {
      kind: 'fieldErrors',
      errors: errors as Partial<Record<ReminderFormField, string>>
    };
  }
  if (status === 404) return { kind: 'gardenMissing' };
  if (status === 409) {
    return refusesCrops(errors)
      ? { kind: 'cropNotAlive' }
      : { kind: 'duplicateId' };
  }
  return { kind: 'unexpected', error };
}

function mapUpdateError(error: ApiError): ReminderWriteFailure {
  const { status, errors } = error;
  if (status === 400 && errors && Object.keys(errors).length > 0) {
    return {
      kind: 'fieldErrors',
      errors: errors as Partial<
        Record<ReminderFormField | 'dismissedReason', string>
      >
    };
  }
  if (status === 404) return { kind: 'notFound' };
  if (status === 409) return { kind: 'typeLocked' };
  return { kind: 'unexpected', error };
}

function mapDeleteError(error: ApiError): ReminderWriteFailure {
  if (error.status === 404) return { kind: 'notFound' };
  return { kind: 'unexpected', error };
}

export function mapReminderWriteError(
  error: unknown,
  operation: ReminderWriteOperation
): ReminderWriteFailure {
  if (
    error instanceof PreconditionFailedError ||
    (error instanceof ApiError && error.status === 412)
  ) {
    return { kind: 'conflictVersion' };
  }

  if (!(error instanceof ApiError)) {
    return { kind: 'unexpected', error };
  }

  switch (operation.kind) {
    case 'create':
      return mapCreateError(error);
    case 'update':
      return mapUpdateError(error);
    case 'delete':
      return mapDeleteError(error);
  }
}
