import { ApiError } from '../../../shared/errors/ApiError';
import { isConflictError } from '../../../shared/errors/isConflictError';
import { isUnauthorizedError } from '../../../shared/errors/isUnauthorizedError';

export const DELETION_FAILURES = {
  unconfirmed: 'unconfirmed',
  notRegistered: 'notRegistered'
} as const;

export type DeletionFailure =
  (typeof DELETION_FAILURES)[keyof typeof DELETION_FAILURES];

const FIRST_SERVER_ERROR_STATUS = 500;

export function resolveDeletionFailure(error: unknown): DeletionFailure | null {
  if (isUnauthorizedError(error)) return null;
  return isConflictError(error)
    ? DELETION_FAILURES.notRegistered
    : DELETION_FAILURES.unconfirmed;
}

export function mayHaveRegisteredDeletion(error: unknown): boolean {
  return (
    !(error instanceof ApiError) || error.status >= FIRST_SERVER_ERROR_STATUS
  );
}
