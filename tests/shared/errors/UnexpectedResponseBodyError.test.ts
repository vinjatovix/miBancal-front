import { describe, expect, it } from 'vitest';

import { UnexpectedResponseBodyError } from '../../../src/shared/errors/UnexpectedResponseBodyError';
import { classifyFailure } from '../../../src/shared/errors/classifyFailure';
import { shouldReportFailure } from '../../../src/shared/observability/reportUnexpectedError';

describe('UnexpectedResponseBodyError', () => {
  it('is a named error with a fixed message and no cause', () => {
    const error = new UnexpectedResponseBodyError();

    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe('UnexpectedResponseBodyError');
    expect(error.message).toBe('Unexpected response body');
    expect(error.cause).toBeUndefined();
  });

  it('is classified as an unknown failure that gets reported', () => {
    const kind = classifyFailure(new UnexpectedResponseBodyError());

    expect(kind).toBe('unknown');
    expect(shouldReportFailure(kind)).toBe(true);
  });
});
