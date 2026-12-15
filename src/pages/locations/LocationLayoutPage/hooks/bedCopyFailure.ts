import { ApiError } from '../../../../shared/errors/ApiError';
import { NetworkError } from '../../../../shared/errors/NetworkError';

export type BedCopyFailure =
  | 'layoutChanged'
  | 'sourceMissing'
  | 'unconfirmed'
  | 'retryable';

function classifyConflict(error: ApiError): BedCopyFailure {
  return error.errors?.conflictType ? 'layoutChanged' : 'unconfirmed';
}

function classifyApiError(error: ApiError): BedCopyFailure {
  if (error.status === 409) return classifyConflict(error);
  if (error.status === 404) return 'sourceMissing';
  return 'retryable';
}

export function classifyBedCopyFailure(error: unknown): BedCopyFailure {
  if (error instanceof NetworkError) return 'unconfirmed';
  if (error instanceof ApiError) return classifyApiError(error);
  return 'retryable';
}
