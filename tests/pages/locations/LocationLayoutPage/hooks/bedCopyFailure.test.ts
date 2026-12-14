import { describe, expect, it } from 'vitest';

import { classifyBedCopyFailure } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/bedCopyFailure';
import { ApiError } from '../../../../../src/shared/errors/ApiError';
import { NetworkError } from '../../../../../src/shared/errors/NetworkError';
import { BED_COPY_CONFLICT_ERRORS } from '../../../../fixtures/beds/bedDuplication';

describe('classifyBedCopyFailure', () => {
  it('treats a network failure as unconfirmed', () => {
    expect(classifyBedCopyFailure(new NetworkError(new TypeError('x')))).toBe(
      'unconfirmed'
    );
  });

  it('treats a timeout as unconfirmed', () => {
    const timeout = new DOMException('timed out', 'TimeoutError');

    expect(classifyBedCopyFailure(new NetworkError(timeout))).toBe(
      'unconfirmed'
    );
  });

  it('treats a conflict without conflict type as unconfirmed', () => {
    const error = new ApiError(
      'conflict',
      409,
      BED_COPY_CONFLICT_ERRORS.copyIdInUse
    );

    expect(classifyBedCopyFailure(error)).toBe('unconfirmed');
  });

  it('treats a conflict without errors as unconfirmed', () => {
    expect(classifyBedCopyFailure(new ApiError('conflict', 409))).toBe(
      'unconfirmed'
    );
  });

  it.each([400, 422, 500])('lets the user retry after a %i', (status) => {
    expect(classifyBedCopyFailure(new ApiError('failure', status))).toBe(
      'retryable'
    );
  });

  it.each([new Error('boom'), 'boom', undefined])(
    'lets the user retry after an unexpected failure %#',
    (error) => {
      expect(classifyBedCopyFailure(error)).toBe('retryable');
    }
  );

  it.each([
    BED_COPY_CONFLICT_ERRORS.bedOverlap,
    BED_COPY_CONFLICT_ERRORS.concurrentModification,
    { conflictType: 'somethingNew' }
  ])('treats a conflict with a cause as a changed layout %#', (errors) => {
    expect(classifyBedCopyFailure(new ApiError('conflict', 409, errors))).toBe(
      'layoutChanged'
    );
  });

  it('treats a conflict with an empty cause as unconfirmed', () => {
    const error = new ApiError('conflict', 409, { conflictType: '' });

    expect(classifyBedCopyFailure(error)).toBe('unconfirmed');
  });

  it('treats a missing bed as a missing source', () => {
    expect(classifyBedCopyFailure(new ApiError('not found', 404))).toBe(
      'sourceMissing'
    );
  });
});
