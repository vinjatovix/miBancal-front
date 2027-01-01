import { describe, expect, it } from 'vitest';

import {
  classifyLayoutSaveError,
  LAYOUT_SAVE_RESULTS
} from '../../../../../src/pages/locations/LocationLayoutPage/hooks/layoutSaveFailure';
import { findRejectedCropData } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/rejectedCropData';
import { ApiError } from '../../../../../src/shared/errors/ApiError';
import { BatchRequestError } from '../../../../../src/shared/errors/BatchRequestError';
import { buildCropPlacementItem } from '../../../../fixtures/plantInstances/buildPlantInstance';

const NAMES = new Map([
  ['a', 'Tomate'],
  ['new', 'Albahaca'],
  ['retired', 'Lechuga']
]);
const nameOf = (id: string) => NAMES.get(id);
const isNewCrop = (id: string) => id === 'new';

describe('findRejectedCropData', () => {
  it('finds the crop by its index in the batch that failed', () => {
    expect(
      findRejectedCropData(
        { 'items.1.sownAt': 'must not be after transplantedAt' },
        ['a', 'retired'],
        nameOf,
        isNewCrop
      )
    ).toEqual({ cropName: 'Lechuga', field: 'sownAt' });
  });

  it.each(['variety', 'notes'] as const)('names the rejected %s', (field) => {
    expect(
      findRejectedCropData(
        { [`items.0.${field}`]: 'is too long' },
        ['a'],
        nameOf,
        isNewCrop
      )
    ).toEqual({ cropName: 'Tomate', field });
  });

  it.each([
    ['sownHere', 'origin'],
    ['boughtSeedling', 'origin'],
    ['boughtSeedling.sownAtEstimated', 'origin'],
    ['boughtSeedling.plantedAt', 'plantedAt'],
    ['boughtSeedling.nursery', 'nursery'],
    ['holeId', 'origin']
  ])('takes the key %s as the data %s', (key, field) => {
    expect(
      findRejectedCropData(
        { [`items.0.${key}`]: 'invalid' },
        ['a'],
        nameOf,
        isNewCrop
      )
    ).toEqual({ cropName: 'Tomate', field });
  });

  it('does not blame the origin for the hole of a new seed', () => {
    const rejectedHole = { 'items.0.holeId': 'only in a seedbed' };

    expect(
      findRejectedCropData(rejectedHole, ['new'], nameOf, isNewCrop)
    ).toBeNull();
    expect(
      findRejectedCropData(
        { ...rejectedHole, 'items.0.boughtSeedling': 'invalid' },
        ['new'],
        nameOf,
        isNewCrop
      )
    ).toEqual({ cropName: 'Albahaca', field: 'origin' });
  });

  it('names the other data rejected in a new seed besides its hole', () => {
    expect(
      findRejectedCropData(
        { 'items.0.holeId': 'only in a seedbed', 'items.0.variety': 'invalid' },
        ['new'],
        nameOf,
        isNewCrop
      )
    ).toEqual({ cropName: 'Albahaca', field: 'variety' });
  });

  it.each([
    ['another field', { 'items.0.endedAt': 'invalid' }],
    ['an index outside the batch', { 'items.7.sownAt': 'invalid' }],
    ['a key without an item', { sownAt: 'invalid' }]
  ])('ignores %s', (_, errors) => {
    expect(findRejectedCropData(errors, ['a'], nameOf, isNewCrop)).toBeNull();
  });

  it('ignores a response without field errors', () => {
    expect(
      findRejectedCropData(undefined, ['a'], nameOf, isNewCrop)
    ).toBeNull();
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

describe('classifyLayoutSaveError with a rejected hole', () => {
  it.each([
    [
      'a new crop as a general error',
      true,
      { kind: LAYOUT_SAVE_RESULTS.error }
    ],
    [
      'a saved crop as its origin',
      false,
      {
        kind: LAYOUT_SAVE_RESULTS.cropDataRejected,
        cropName: 'Tomate',
        field: 'origin'
      }
    ]
  ])('explains the hole of %s', (_, isNew, expected) => {
    const crop = buildCropPlacementItem({ id: 'a', bedId: 'bed-1', isNew });
    const rejected = new BatchRequestError(
      new ApiError('Validation failed', 400, { 'items.0.holeId': 'invalid' }),
      ['a']
    );

    expect(
      classifyLayoutSaveError(
        rejected,
        new Map([['bed-1', [crop]]]),
        new Map(),
        nameOf
      )
    ).toEqual(expected);
  });
});
