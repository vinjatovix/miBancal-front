import { describe, expect, it } from 'vitest';

import type { CropRemovalItem } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/layoutPlantingDraftRemovals';
import {
  classifyLayoutSaveError,
  LAYOUT_SAVE_RESULTS,
  type LayoutSaveFailure
} from '../../../../../src/pages/locations/LocationLayoutPage/hooks/layoutSaveFailure';
import { ApiError } from '../../../../../src/shared/errors/ApiError';
import { BatchRequestError } from '../../../../../src/shared/errors/BatchRequestError';
import { NetworkError } from '../../../../../src/shared/errors/NetworkError';
import { PreconditionFailedError } from '../../../../../src/shared/errors/PreconditionFailedError';
import { CROP_END_REASONS } from '../../../../../src/types/PlantInstance/PlantInstance';
import type { SpatialConflictErrorDetail } from '../../../../../src/types/PlantInstance/PlantInstance';
import type {
  CropPlacementItem,
  CropRemoval
} from '../../../../../src/types/PlantInstance/plantPlacementTypes';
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

const NO_REMOVALS: ReadonlyMap<string, readonly CropRemovalItem[]> = new Map();
const NOT_GERMINATED: CropRemoval = { reason: 'not_germinated' };
const DEAD: CropRemoval = { reason: 'dead', endedAt: '2026-12-04' };

function removalsOf(
  removals: readonly CropRemoval[]
): ReadonlyMap<string, readonly CropRemovalItem[]> {
  const items = removals.map((removal, index) => {
    const id = `crop-${index}`;
    return { id, crop: buildCropPlacementItem({ id, bedId: BED_ID }), removal };
  });
  return new Map([[BED_ID, items]]);
}

function classify(
  error: unknown,
  crops = cropsByBed,
  removals = NO_REMOVALS
): LayoutSaveFailure {
  return classifyLayoutSaveError(error, crops, removals, () => undefined);
}

function classifyRemovalRejection(
  removals: readonly CropRemoval[],
  errors: Record<string, string>
) {
  const itemIds = removals.map((_, index) => `crop-${index}`);
  return classify(
    inBatch(new ApiError('Validation failed', 400, errors), itemIds),
    cropsByBed,
    removalsOf(removals)
  );
}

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
  it('recognizes a lost connection in a batch', () => {
    const lost = new NetworkError(new TypeError('Failed to fetch'));

    expect(classify(new BatchRequestError(lost, ['crop-1']))).toEqual({
      kind: 'offline'
    });
  });

  it.each([
    ['direct', new PreconditionFailedError()],
    ['wrapped', inBatch(new PreconditionFailedError())]
  ])('classifies a %s 412 as preconditionFailed', (_label, error) => {
    expect(classify(error)).toEqual({
      kind: LAYOUT_SAVE_RESULTS.preconditionFailed
    });
  });

  it('classifies a 413 as payloadTooLarge', () => {
    const error = inBatch(new ApiError('Request body too large', 413), ['a']);

    expect(classify(error)).toEqual({
      kind: LAYOUT_SAVE_RESULTS.payloadTooLarge
    });
  });

  it.each([
    ['without detail', new Error('offline')],
    ['as a non-error value', 'offline'],
    ['as another api error', inBatch(new ApiError('Server error', 500))]
  ])('classifies a failure %s as error', (_label, error) => {
    expect(classify(error)).toEqual({
      kind: LAYOUT_SAVE_RESULTS.error
    });
  });

  describe('400 bad request', () => {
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

      const result = classify(error, localCropsByBed, NO_REMOVALS);

      expect(result).toEqual({
        kind: LAYOUT_SAVE_RESULTS.seedLotRejected,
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

      const result = classify(error, localCropsByBed, NO_REMOVALS);

      expect(result).toEqual({
        kind: LAYOUT_SAVE_RESULTS.seedLotRejected,
        rejectedLotIds: ['lot-1', 'lot-2']
      });
    });

    it.each<[string, readonly CropRemoval[], Record<string, string>]>([
      [
        'the only seed',
        [NOT_GERMINATED],
        { 'items.0.reason': 'Already germinated' }
      ],
      [
        'a seed with a two digit index',
        [...Array.from({ length: 12 }, () => DEAD), NOT_GERMINATED],
        { 'items.12.reason': 'Already germinated' }
      ],
      [
        'a seed next to a rejected end day',
        [DEAD, NOT_GERMINATED],
        {
          'items.0.endedAt': 'Must not be before the crop entered',
          'items.1.reason': 'Already germinated'
        }
      ],
      [
        'a seed next to another rejected reason',
        [DEAD, NOT_GERMINATED],
        {
          'items.0.reason': 'Unknown reason',
          'items.1.reason': 'Already germinated'
        }
      ]
    ])(
      'classifies the rejected not_germinated reason of %s as removalReasonRejected',
      (_label, removals, errors) => {
        expect(classifyRemovalRejection(removals, errors)).toEqual({
          kind: LAYOUT_SAVE_RESULTS.removalReasonRejected
        });
      }
    );

    it.each<[CropRemoval['reason'], CropRemoval]>([
      ['mistake', { reason: 'mistake' }],
      ['thinned', { reason: CROP_END_REASONS.thinned, endedAt: '2026-12-04' }],
      ['dead', DEAD],
      ['harvested', { reason: 'harvested', endedAt: '2026-12-04' }]
    ])(
      'classifies a rejected %s reason as error even with a not_germinated seed in the batch',
      (_reason, removal) => {
        expect(
          classifyRemovalRejection([removal, NOT_GERMINATED], {
            'items.0.reason': 'Unknown reason'
          })
        ).toEqual({ kind: LAYOUT_SAVE_RESULTS.error });
      }
    );

    it('classifies a not_germinated reason rejected in the second bed as removalReasonRejected', () => {
      const removalsByBed = new Map([
        ...removalsOf([DEAD]),
        [
          'bed-2',
          [
            {
              id: 'late-seed',
              crop: buildCropPlacementItem({ id: 'late-seed', bedId: 'bed-2' }),
              removal: NOT_GERMINATED
            }
          ]
        ]
      ]);
      const error = inBatch(
        new ApiError('Validation failed', 400, {
          'items.0.reason': 'Already germinated'
        }),
        ['late-seed']
      );

      const result = classify(error, cropsByBed, removalsByBed);

      expect(result).toEqual({
        kind: LAYOUT_SAVE_RESULTS.removalReasonRejected
      });
    });

    it.each([['items.0.position'], ['items.0.reason']])(
      'classifies a 400 with %s as error when no removals are pending',
      (key) => {
        const error = inBatch(
          new ApiError('Bad request', 400, { [key]: 'Invalid value' }),
          ['a', 'b']
        );

        const result = classify(error);

        expect(result).toEqual({ kind: LAYOUT_SAVE_RESULTS.error });
      }
    );

    it.each([
      ['items.0.position'],
      ['items.0.endedAt'],
      ['items.0.reasonCode'],
      ['items.1.reason'],
      ['reason']
    ])(
      'classifies a 400 with only %s as error for a single not_germinated seed',
      (key) => {
        expect(
          classifyRemovalRejection([NOT_GERMINATED], { [key]: 'Invalid value' })
        ).toEqual({ kind: LAYOUT_SAVE_RESULTS.error });
      }
    );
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

        expect(classify(error)).toEqual({
          kind: LAYOUT_SAVE_RESULTS.concurrentModification
        });
      });

      it('classifies a change between owners as differentOwner', () => {
        const error = inBatch(
          conflict({ conflictType: 'differentOwner' }, message)
        );

        expect(classify(error)).toEqual({
          kind: LAYOUT_SAVE_RESULTS.differentOwner
        });
      });

      it.each([
        ['without conflictType', { itemIndex: '0' }],
        ['with an unknown conflictType', { conflictType: 'foo' }],
        ['without errors', undefined]
      ])('classifies a 409 %s as generalConflict', (_label, errors) => {
        const error = inBatch(conflict(errors, message));

        expect(classify(error)).toEqual({
          kind: LAYOUT_SAVE_RESULTS.generalConflict
        });
      });

      it('marks the offending crop of a bounds conflict', () => {
        const error = inBatch(
          conflict(
            { conflictType: 'bounds', itemIndex: '1', bedBounds: '120x80' },
            message
          )
        );

        expect(classify(error)).toEqual({
          kind: LAYOUT_SAVE_RESULTS.spatialConflict,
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

        const result = classify(error);

        expect(result).toMatchObject({
          kind: LAYOUT_SAVE_RESULTS.spatialConflict,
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

        expect(classify(error)).toMatchObject({
          kind: LAYOUT_SAVE_RESULTS.spatialConflict,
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
        expect(classify(error)).toMatchObject({
          kind: LAYOUT_SAVE_RESULTS.spatialConflict,
          mark: null
        });
      });
    }
  );
});
