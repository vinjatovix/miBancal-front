import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  reportExportFailure,
  shouldShowExportError
} from '../../../../src/pages/settings/hooks/personalDataExportErrors';
import { ApiError } from '../../../../src/shared/errors/ApiError';
import { NetworkError } from '../../../../src/shared/errors/NetworkError';
import { UnexpectedResponseBodyError } from '../../../../src/shared/errors/UnexpectedResponseBodyError';
import { getUnexpectedErrorReports } from '../../../test-utils/unexpectedErrorReports';

function abortError() {
  return new DOMException('This operation was aborted', 'AbortError');
}

function timeoutError() {
  return new NetworkError(
    new DOMException('The operation was aborted due to timeout', 'TimeoutError')
  );
}

describe('shouldShowExportError', () => {
  it.each([
    ['a 401', new ApiError('Unauthorized', 401)],
    ['an abort', abortError()]
  ])('hides %s', (_, error) => {
    expect(shouldShowExportError(error)).toBe(false);
  });

  it.each([
    ['a 500', new ApiError('Export failed', 500)],
    ['a network failure', new NetworkError(new TypeError('Failed to fetch'))],
    ['a timeout', timeoutError()],
    ['an invalid body', new UnexpectedResponseBodyError()]
  ])('shows %s', (_, error) => {
    expect(shouldShowExportError(error)).toBe(true);
  });
});

describe('reportExportFailure', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each([
    ['a 500', new ApiError('Export failed', 500), 'unavailable'],
    ['an invalid body', new UnexpectedResponseBodyError(), 'unknown']
  ])('reports %s', (_, error, kind) => {
    const consoleError = vi
      .spyOn(console, 'error')
      .mockImplementation(() => {});

    reportExportFailure(error);

    expect(getUnexpectedErrorReports(consoleError)).toEqual([
      expect.objectContaining({ kind })
    ]);
  });

  it.each([
    ['a network failure', new NetworkError(new TypeError('Failed to fetch'))],
    ['a timeout', timeoutError()],
    ['a 401', new ApiError('Unauthorized', 401)],
    ['an abort', abortError()]
  ])('does not report %s', (_, error) => {
    const consoleError = vi
      .spyOn(console, 'error')
      .mockImplementation(() => {});

    reportExportFailure(error);

    expect(consoleError).not.toHaveBeenCalled();
  });
});
