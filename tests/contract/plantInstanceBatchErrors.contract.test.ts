import { describe, expect, it } from 'vitest';
import { buildPayloadTooLargeError } from '../fixtures/plantInstances/buildPayloadTooLargeError';
import { buildSpatialConflictError } from '../fixtures/plantInstances/buildSpatialConflictError';
import { assertContractResponse, validateSchema } from './openApiContract';

const BED_ID = 'd3b07384-d113-48e0-bb12-f0183f05b0c8';
const CROP_ID = '3fa85f64-5717-4562-b3fc-2c963f66afa6';

describe('SpatialConflictError schema validation', () => {
  it.each([
    ['bounds', { conflictType: 'bounds', itemIndex: '0', bedBounds: '120x80' }],
    [
      'internal spacing',
      {
        conflictType: 'internal',
        itemIndex: '2',
        collidingWithIndex: '3',
        distance: '7.5cm',
        minRequired: '10cm'
      }
    ],
    [
      'existing',
      {
        conflictType: 'existing',
        itemIndex: '1',
        collidingWithCropId: CROP_ID
      }
    ],
    [
      'internal same position',
      {
        conflictType: 'internal',
        itemIndex: '0',
        collidingWithIndex: '1',
        rule: 'onePerPosition'
      }
    ],
    [
      'concurrent modification',
      { conflictType: 'concurrentModification', bedId: BED_ID }
    ],
    ['without conflictType', { itemIndex: '0' }]
  ])('validates a %s conflict fixture', (_label, errors) => {
    const violations = validateSchema(
      'SpatialConflictError',
      buildSpatialConflictError(errors)
    );

    expect(violations).toEqual([]);
  });

  it('validates a conflict fixture without errors', () => {
    expect(
      validateSchema('SpatialConflictError', buildSpatialConflictError())
    ).toEqual([]);
  });

  it('rejects a conflict fixture without message', () => {
    const payload = { errors: { conflictType: 'bounds' } };

    expect(validateSchema('SpatialConflictError', payload)).not.toEqual([]);
  });
});

describe('PayloadTooLargeError response validation', () => {
  it.each(['POST', 'PATCH', 'DELETE'])(
    'validates the 413 fixture for %s /plant-instances/batch',
    async (method) => {
      await expect(
        assertContractResponse({
          method,
          path: '/api/v1/plant-instances/batch',
          status: 413,
          contentType: 'application/json',
          body: buildPayloadTooLargeError()
        })
      ).resolves.toBeUndefined();
    }
  );

  it('rejects a 413 body without message', async () => {
    await expect(
      assertContractResponse({
        method: 'POST',
        path: '/api/v1/plant-instances/batch',
        status: 413,
        contentType: 'application/json',
        body: { errors: { body: 'too large' } }
      })
    ).rejects.toThrow();
  });
});

describe('ValidationError response of a batch removal', () => {
  it.each([
    ['end day', { 'items.0.endedAt': 'Must not be before the crop entered' }],
    [
      'reason',
      {
        'items.0.reason':
          'Must be one of harvested, dead, mistake, not_germinated, thinned'
      }
    ]
  ])('validates the 400 fixture for an invalid %s', async (_label, errors) => {
    await expect(
      assertContractResponse({
        method: 'DELETE',
        path: '/api/v1/plant-instances/batch',
        status: 400,
        contentType: 'application/json',
        body: { message: 'Validation failed', errors }
      })
    ).resolves.toBeUndefined();
  });
});
