import { describe, expect, it } from 'vitest';

import { classifyTransplantFailure } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/transplantFailure';
import { ApiError } from '../../../../../src/shared/errors/ApiError';
import { PreconditionFailedError } from '../../../../../src/shared/errors/PreconditionFailedError';
import type { TransplantPlantInstancesRequest } from '../../../../../src/types/PlantInstance/PlantInstance';
import { buildPayloadTooLargeError } from '../../../../fixtures/plantInstances/buildPayloadTooLargeError';
import { buildSpatialConflictError } from '../../../../fixtures/plantInstances/buildSpatialConflictError';

const REQUEST: TransplantPlantInstancesRequest = {
  transplantedAt: '2026-12-21',
  items: [
    { id: 'lettuce', version: 1, bedId: 'pot', position: { x: 10, y: 10 } },
    { id: 'onion', version: 2, bedId: 'pot', position: { x: 12, y: 10 } }
  ]
};

function conflict(errors?: Record<string, string>, message?: string): ApiError {
  const payload = buildSpatialConflictError(errors, message);
  return new ApiError(payload.message, 409, payload.errors);
}

function badRequest(errors: Record<string, string>): ApiError {
  return new ApiError('Validation failed', 400, errors);
}

describe('classifyTransplantFailure', () => {
  it.each([
    [{ conflictType: 'bounds', itemIndex: '0' }, 'outOfBounds'],
    [
      { conflictType: 'existing', itemIndex: '0', collidingWithCropId: 'x' },
      'collidesWithExisting'
    ],
    [
      { conflictType: 'internal', itemIndex: '0', collidingWithIndex: '1' },
      'collidesInternally'
    ],
    [{ conflictType: 'concurrentModification' }, 'bedChanged'],
    [{ conflictType: 'differentOwner' }, 'differentOwner'],
    [undefined, 'notLiving']
  ] as const)('classifies the 409 %o as %s', (errors, kind) => {
    expect(classifyTransplantFailure(conflict(errors), REQUEST).kind).toBe(
      kind
    );
  });

  it.each([
    [new PreconditionFailedError(), 'cropChanged'],
    [new ApiError('Not found', 404), 'destinationGone'],
    [
      new ApiError(
        buildPayloadTooLargeError().message,
        413,
        buildPayloadTooLargeError().errors
      ),
      'tooMany'
    ],
    [badRequest({ transplantedAt: 'Invalid' }), 'invalidDay'],
    [badRequest({ 'items.1.bedId': 'Not found' }), 'destinationGone'],
    [badRequest({ 'items.0.position': 'Invalid' }), 'validation'],
    [new TypeError('Failed to fetch'), 'error'],
    [new ApiError('Server error', 500), 'error']
  ] as const)('classifies %o as %s', (error, kind) => {
    expect(classifyTransplantFailure(error, REQUEST).kind).toBe(kind);
  });

  it('names every rejected field of a validation failure', () => {
    const failure = classifyTransplantFailure(
      badRequest({ 'items.0.position': 'Invalid', 'items.1.version': 'Bad' }),
      REQUEST
    );

    expect(failure.fields).toEqual(['items.0.position', 'items.1.version']);
  });

  it('reads the cause from conflictType and never from the message', () => {
    const failure = classifyTransplantFailure(
      conflict({ conflictType: 'existing', itemIndex: '0' }, 'bounds'),
      REQUEST
    );

    expect(failure.kind).toBe('collidesWithExisting');
  });

  it('takes the crop from errors.cropId', () => {
    const failure = classifyTransplantFailure(
      conflict({ conflictType: 'bounds', itemIndex: '0', cropId: 'onion' }),
      REQUEST
    );

    expect(failure.cropId).toBe('onion');
  });

  it('takes the crop from the item index of the request without cropId', () => {
    const failure = classifyTransplantFailure(
      conflict({ conflictType: 'bounds', itemIndex: '1' }),
      REQUEST
    );

    expect(failure.cropId).toBe('onion');
  });

  it('takes the colliding crop of an existing conflict', () => {
    const failure = classifyTransplantFailure(
      conflict({
        conflictType: 'existing',
        itemIndex: '0',
        collidingWithCropId: 'pepper'
      }),
      REQUEST
    );

    expect(failure).toMatchObject({
      cropId: 'lettuce',
      collidingCropId: 'pepper'
    });
  });

  it('takes the colliding crop of an internal conflict from the request', () => {
    const failure = classifyTransplantFailure(
      conflict({
        conflictType: 'internal',
        itemIndex: '0',
        collidingWithIndex: '1'
      }),
      REQUEST
    );

    expect(failure).toMatchObject({
      cropId: 'lettuce',
      collidingCropId: 'onion'
    });
  });
});
