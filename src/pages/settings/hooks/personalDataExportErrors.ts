import { ApiError } from '../../../shared/errors/ApiError';
import { classifyFailure } from '../../../shared/errors/classifyFailure';
import {
  reportUnexpectedError,
  shouldReportFailure,
  toUnexpectedErrorReport
} from '../../../shared/observability/reportUnexpectedError';

const UNAUTHORIZED_STATUS = 401;

function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === 'AbortError';
}

function isUnauthorized(error: unknown): boolean {
  return error instanceof ApiError && error.status === UNAUTHORIZED_STATUS;
}

function isHandledElsewhere(error: unknown): boolean {
  return isUnauthorized(error) || isAbortError(error);
}

export function shouldShowExportError(error: unknown): boolean {
  return !isHandledElsewhere(error);
}

export function reportExportFailure(error: unknown): void {
  if (isHandledElsewhere(error)) return;
  const kind = classifyFailure(error);
  if (shouldReportFailure(kind)) {
    reportUnexpectedError(toUnexpectedErrorReport(error, { kind }), error);
  }
}
