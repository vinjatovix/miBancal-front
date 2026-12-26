import { describe, expect, it } from 'vitest';

import {
  DELETION_FAILURES,
  mayHaveRegisteredDeletion,
  resolveDeletionFailure
} from '../../../../src/pages/settings/utils/deletionFailure';
import { ApiError } from '../../../../src/shared/errors/ApiError';
import { NetworkError } from '../../../../src/shared/errors/NetworkError';

const { notRegistered, unconfirmed } = DELETION_FAILURES;

describe('deletionFailure', () => {
  it.each([
    ['a 409', new ApiError('Conflict', 409), notRegistered, false],
    ['a 401', new ApiError('Unauthorized', 401), null, false],
    ['a 403', new ApiError('Forbidden', 403), unconfirmed, false],
    ['a 429', new ApiError('Too many requests', 429), unconfirmed, false],
    ['a 500', new ApiError('Internal Server Error', 500), unconfirmed, true],
    ['a 503', new ApiError('Service Unavailable', 503), unconfirmed, true],
    [
      'no answer',
      new NetworkError(new TypeError('offline')),
      unconfirmed,
      true
    ],
    [
      'a timeout',
      new DOMException('Timed out', 'TimeoutError'),
      unconfirmed,
      true
    ]
  ])('resolves %s', (_case, error, failure, mayHaveRegistered) => {
    expect(resolveDeletionFailure(error)).toBe(failure);
    expect(mayHaveRegisteredDeletion(error)).toBe(mayHaveRegistered);
  });
});
