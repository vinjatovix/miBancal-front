import { isUnauthorizedError } from '../../../shared/errors/isUnauthorizedError';
import { reportFailure } from '../../../shared/observability/reportFailure';

function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === 'AbortError';
}

function isHandledElsewhere(error: unknown): boolean {
  return isUnauthorizedError(error) || isAbortError(error);
}

export function shouldShowExportError(error: unknown): boolean {
  return !isHandledElsewhere(error);
}

export function reportExportFailure(error: unknown): void {
  if (!isHandledElsewhere(error)) reportFailure(error);
}
