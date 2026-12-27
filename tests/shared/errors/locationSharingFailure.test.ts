import { describe, expect, it } from 'vitest';

import { ApiError } from '../../../src/shared/errors/ApiError';
import {
  classifyLocationSharingFailure,
  LOCATION_SHARING_FAILURES
} from '../../../src/shared/errors/locationSharingFailure';

describe('classifyLocationSharingFailure', () => {
  it.each([
    [400, LOCATION_SHARING_FAILURES.refusedEmail],
    [403, LOCATION_SHARING_FAILURES.ownerOnly],
    [404, LOCATION_SHARING_FAILURES.gone],
    [429, LOCATION_SHARING_FAILURES.tooManyRequests],
    [500, LOCATION_SHARING_FAILURES.unknown]
  ])('reads a %i as %s', (status, failure) => {
    expect(classifyLocationSharingFailure(new ApiError('', status))).toBe(
      failure
    );
  });

  it.each([
    LOCATION_SHARING_FAILURES.alreadyEditor,
    LOCATION_SHARING_FAILURES.editorLimitReached,
    LOCATION_SHARING_FAILURES.concurrentModification
  ])('reads the %s conflict', (conflictType) => {
    expect(
      classifyLocationSharingFailure(new ApiError('', 409, { conflictType }))
    ).toBe(conflictType);
  });

  it('does not guess an unknown conflict nor a foreign error', () => {
    expect(
      classifyLocationSharingFailure(
        new ApiError('', 409, { conflictType: 'other' })
      )
    ).toBe(LOCATION_SHARING_FAILURES.unknown);
    expect(classifyLocationSharingFailure(new Error('x'))).toBe(
      LOCATION_SHARING_FAILURES.unknown
    );
  });
});
