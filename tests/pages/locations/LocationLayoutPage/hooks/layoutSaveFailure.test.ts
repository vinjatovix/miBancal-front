import { describe, expect, it } from 'vitest';

import { classifyLayoutSaveError } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/layoutSaveFailure';
import { ApiError } from '../../../../../src/shared/errors/ApiError';
import { BatchRequestError } from '../../../../../src/shared/errors/BatchRequestError';
import { PreconditionFailedError } from '../../../../../src/shared/errors/PreconditionFailedError';
import type { SpatialConflictErrorDetail } from '../../../../../src/types/PlantInstance/PlantInstance';
import type { CropPlacementItem } from '../../../../../src/types/PlantInstance/plantPlacementTypes';
import { buildCropPlacementItem } from '../../../../fixtures/plantInstances/buildPlantInstance';
import { buildSpatialConflictError } from '../../../../fixtures/plantInstances/buildSpatialConflictError';

const BED_ID = 'bed-1';

const cropA = buildCropPlacementItem({
  id: 'a',
  bedId: BED_ID,
  position: { x: 10, y: 10 },
  growthStatus: 'planted'
});
const cropB = buildCropPlacementItem({
  id: 'b',
  bedId: BED_ID,
  position: { x: 30, y: 20 },
  growthStatus: 'growing'
});

const cropsByBed: ReadonlyMap<string, readonly CropPlacementItem[]> = new Map([
  [BED_ID, [cropA, cropB]]
]);

function conflict(
  errors: SpatialConflictErrorDetail | undefined,
  message = 'Spatial conflict'
): ApiError {
  const payload = buildSpatialConflictError(errors, message);
  return new ApiError(payload.message, 409, payload.errors);
}

function inBatch(cause: unknown, itemIds: readonly string[] = ['a', 'b']) {
  return new BatchRequestError(cause, itemIds);
}

describe('classifyLayoutSaveError', () => {
  it.each([
    ['direct', new PreconditionFailedError()],
    ['wrapped', inBatch(new PreconditionFailedError())]
  ])('classifies a %s 412 as preconditionFailed', (_label, error) => {
    expect(classifyLayoutSaveError(error, cropsByBed)).toEqual({
      kind: 'preconditionFailed'
    });
  });

  it('classifies a 413 as payloadTooLarge', () => {
    const error = inBatch(new ApiError('Request body too large', 413), ['a']);

    expect(classifyLayoutSaveError(error, cropsByBed)).toEqual({
      kind: 'payloadTooLarge'
    });
  });

  it.each([
    ['without detail', new Error('offline')],
    ['as a non-error value', 'offline'],
    ['as another api error', inBatch(new ApiError('Server error', 500))]
  ])('classifies a failure %s as error', (_label, error) => {
    expect(classifyLayoutSaveError(error, cropsByBed)).toEqual({
      kind: 'error'
    });
  });

  describe('400 bad request and seed lot rejection', () => {
    it('classifies a 400 with items.1.seedLotId as seedLotRejected with the lot of itemIds[1]', () => {
      const cropWithLot = buildCropPlacementItem({
        id: 'b',
        bedId: BED_ID,
        seedLotId: 'lot-x'
      });
      const localCropsByBed = new Map([[BED_ID, [cropA, cropWithLot]]]);
      const error = inBatch(
        new ApiError('Bad request', 400, {
          'items.1.seedLotId': 'Lote no válido'
        }),
        ['a', 'b']
      );

      const result = classifyLayoutSaveError(error, localCropsByBed);

      expect(result).toEqual({
        kind: 'seedLotRejected',
        rejectedLotIds: ['lot-x']
      });
    });

    it('deduplicates multiple rejections of the same lot and preserves distinct lots once each', () => {
      const crop1 = buildCropPlacementItem({
        id: 'c1',
        bedId: BED_ID,
        seedLotId: 'lot-1'
      });
      const crop2 = buildCropPlacementItem({
        id: 'c2',
        bedId: BED_ID,
        seedLotId: 'lot-1'
      });
      const crop3 = buildCropPlacementItem({
        id: 'c3',
        bedId: BED_ID,
        seedLotId: 'lot-2'
      });
      const localCropsByBed = new Map([[BED_ID, [crop1, crop2, crop3]]]);
      const error = inBatch(
        new ApiError('Bad request', 400, {
          'items.0.seedLotId': 'Lote no válido',
          'items.1.seedLotId': 'Lote no válido',
          'items.2.seedLotId': 'Lote no válido'
        }),
        ['c1', 'c2', 'c3']
      );

      const result = classifyLayoutSaveError(error, localCropsByBed);

      expect(result).toEqual({
        kind: 'seedLotRejected',
        rejectedLotIds: ['lot-1', 'lot-2']
      });
    });

    it('classifies other 400 errors without seedLotId as error', () => {
      const error = inBatch(
        new ApiError('Bad request', 400, {
          'items.0.position': 'Posición fuera del bancal'
        }),
        ['a', 'b']
      );

      const result = classifyLayoutSaveError(error, cropsByBed);

      expect(result).toEqual({ kind: 'error' });
    });
  });

  describe.each(['Spatial conflict', 'Bed 9 is too small'])(
    'with message %j',
    (message) => {
      it('classifies a concurrent modification', () => {
        const error = inBatch(
          conflict(
            { conflictType: 'concurrentModification', bedId: BED_ID },
            message
          )
        );

        expect(classifyLayoutSaveError(error, cropsByBed)).toEqual({
          kind: 'concurrentModification'
        });
      });

      it.each([
        ['without conflictType', { itemIndex: '0' }],
        ['with an unknown conflictType', { conflictType: 'foo' }],
        ['without errors', undefined]
      ])('classifies a 409 %s as generalConflict', (_label, errors) => {
        const error = inBatch(conflict(errors, message));

        expect(classifyLayoutSaveError(error, cropsByBed)).toEqual({
          kind: 'generalConflict'
        });
      });

      it('marks the offending crop of a bounds conflict', () => {
        const error = inBatch(
          conflict(
            { conflictType: 'bounds', itemIndex: '1', bedBounds: '120x80' },
            message
          )
        );

        expect(classifyLayoutSaveError(error, cropsByBed)).toEqual({
          kind: 'spatialConflict',
          conflict: {
            cause: 'bounds',
            itemIndex: 1,
            samePosition: false,
            bedBoundsCm: { width: 120, height: 80 }
          },
          mark: {
            cropId: 'b',
            position: { x: 30, y: 20 },
            growthStatus: 'growing'
          }
        });
      });

      it('marks the colliding item of an internal conflict', () => {
        const error = inBatch(
          conflict(
            {
              conflictType: 'internal',
              itemIndex: '1',
              collidingWithIndex: '0'
            },
            message
          )
        );

        const result = classifyLayoutSaveError(error, cropsByBed);

        expect(result).toMatchObject({
          kind: 'spatialConflict',
          mark: { cropId: 'b', collidingCropId: 'a' }
        });
      });

      it('marks the existing crop of an existing conflict', () => {
        const error = inBatch(
          conflict(
            {
              conflictType: 'existing',
              itemIndex: '0',
              collidingWithCropId: 'srv-1'
            },
            message
          )
        );

        expect(classifyLayoutSaveError(error, cropsByBed)).toMatchObject({
          kind: 'spatialConflict',
          mark: { cropId: 'a', collidingCropId: 'srv-1' }
        });
      });

      it.each([
        [
          'an index out of range',
          inBatch(conflict({ conflictType: 'bounds', itemIndex: '5' }, message))
        ],
        [
          'an item not in the draft',
          inBatch(
            conflict({ conflictType: 'bounds', itemIndex: '0' }, message),
            ['gone']
          )
        ],
        [
          'no batch request',
          conflict({ conflictType: 'bounds', itemIndex: '0' }, message)
        ]
      ])('does not mark a crop for %s', (_label, error) => {
        expect(classifyLayoutSaveError(error, cropsByBed)).toMatchObject({
          kind: 'spatialConflict',
          mark: null
        });
      });
    }
  );
});
