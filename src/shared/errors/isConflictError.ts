import { ApiError } from './ApiError';

const CONFLICT_STATUS = 409;

export function isConflictError(error: unknown): boolean {
  return error instanceof ApiError && error.status === CONFLICT_STATUS;
}
