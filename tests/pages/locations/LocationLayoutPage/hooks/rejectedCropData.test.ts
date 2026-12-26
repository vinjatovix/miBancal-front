import { describe, expect, it } from 'vitest';

import {
  classifyLayoutSaveError,
  LAYOUT_SAVE_RESULTS
} from '../../../../../src/pages/locations/LocationLayoutPage/hooks/layoutSaveFailure';
import { findRejectedCropData } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/rejectedCropData';
import { ApiError } from '../../../../../src/shared/errors/ApiError';
import { BatchRequestError } from '../../../../../src/shared/errors/BatchRequestError';

const NAMES = new Map([
  ['a', 'Tomate'],
  ['retired', 'Lechuga']
]);
const nameOf = (id: string) => NAMES.get(id);

describe('findRejectedCropData', () => {
  it('finds the crop by its index in the batch that failed', () => {
    expect(
      findRejectedCropData(
        { 'items.1.sownAt': 'must not be after transplantedAt' },
        ['a', 'retired'],
        nameOf
      )
    ).toEqual({ cropName: 'Lechuga', field: 'sownAt' });
  });

  it.each(['variety', 'notes'] as const)('names the rejected %s', (field) => {
    expect(
      findRejectedCropData(
        { [`items.0.${field}`]: 'is too long' },
        ['a'],
        nameOf
      )
    ).toEqual({ cropName: 'Tomate', field });
  });

  it.each([
    ['another field', { 'items.0.endedAt': 'invalid' }],
    ['an index outside the batch', { 'items.7.sownAt': 'invalid' }],
    ['a key without an item', { sownAt: 'invalid' }]
  ])('ignores %s', (_, errors) => {
    expect(findRejectedCropData(errors, ['a'], nameOf)).toBeNull();
  });

  it('ignores a response without field errors', () => {
    expect(findRejectedCropData(undefined, ['a'], nameOf)).toBeNull();
  });
});

describe('classifyLayoutSaveError with rejected crop data', () => {
  it('names a retired crop that is no longer on the plan', () => {
    const error = new BatchRequestError(
      new ApiError('Validation failed', 400, { 'items.0.sownAt': 'invalid' }),
      ['retired']
    );

    expect(
      classifyLayoutSaveError(error, new Map(), new Map(), nameOf)
    ).toEqual({
      kind: LAYOUT_SAVE_RESULTS.cropDataRejected,
      cropName: 'Lechuga',
      field: 'sownAt'
    });
  });
});
