import { ApiError } from '../../../shared/errors/ApiError';
import { PreconditionFailedError } from '../../../shared/errors/PreconditionFailedError';

export type SeedLotWriteFailure =
  | {
      readonly kind: 'fieldErrors';
      readonly errors: Partial<Record<string, string>>;
    }
  | { readonly kind: 'notFound' }
  | { readonly kind: 'conflict' }
  | { readonly kind: 'conflictVersion' }
  | { readonly kind: 'unexpected'; readonly error: unknown };

export function classifySeedLotWriteError(error: unknown): SeedLotWriteFailure {
  if (
    error instanceof PreconditionFailedError ||
    (error instanceof ApiError && error.status === 412)
  ) {
    return { kind: 'conflictVersion' };
  }

  if (!(error instanceof ApiError)) {
    return { kind: 'unexpected', error };
  }

  const { status, errors } = error;
  if (status === 400 && errors && Object.keys(errors).length > 0) {
    return { kind: 'fieldErrors', errors };
  }
  if (status === 404) return { kind: 'notFound' };
  if (status === 409) return { kind: 'conflict' };

  return { kind: 'unexpected', error };
}
