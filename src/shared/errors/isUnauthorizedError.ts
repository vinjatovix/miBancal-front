import { ApiError } from './ApiError';

const UNAUTHORIZED_STATUS = 401;

export function isUnauthorizedError(error: unknown): boolean {
  return error instanceof ApiError && error.status === UNAUTHORIZED_STATUS;
}
