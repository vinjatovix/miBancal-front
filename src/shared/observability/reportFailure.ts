import { classifyFailure } from '../errors/classifyFailure';
import {
  reportUnexpectedError,
  shouldReportFailure,
  toUnexpectedErrorReport
} from './reportUnexpectedError';

export function reportFailure(error: unknown): void {
  const kind = classifyFailure(error);
  if (shouldReportFailure(kind)) {
    reportUnexpectedError(toUnexpectedErrorReport(error, { kind }), error);
  }
}
