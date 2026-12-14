import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  batchCreateCrops,
  batchRemoveCrops,
  batchUpdateCrops,
  evaluateStoredPlacement
} from '../../../../../src/pages/locations/LocationLayoutPage/hooks/layoutPlantingOperations';
import { computeDuplicatePlacements } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/layoutDuplicatePlacements';
import { MISTAKE_REMOVAL } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/layoutPlantingDraftRemovals';
import {
  batchPlacePlantInstances,
  batchRemovePlantInstances,
  batchUpdatePlantInstances
} from '../../../../../src/services/plantInstances.service';
import { buildCropPlacementItem } from '../../../../fixtures/plantInstances/buildPlantInstance';
import { buildCircleShape } from '../../../../fixtures/beds/buildBedShape';

vi.mock('../../../../../src/services/plantInstances.service', () => ({
  batchPlacePlantInstances: vi.fn(),
  batchRemovePlantInstances: vi.fn(),
  batchUpdatePlantInstances: vi.fn()
}));

const mockedBatchPlace = vi.mocked(batchPlacePlantInstances);
const mockedBatchRemove = vi.mocked(batchRemovePlantInstances);
const mockedBatchUpdate = vi.mocked(batchUpdatePlantInstances);

const BED_ID = 'bed-123';
const BED_DIMENSIONS = {
  id: 'bed-1',
  width: 200,
  height: 100,
  shape: { kind: 'rectangle' }
};

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('evaluateStoredPlacement', () => {
  it('rejects a plant outside the circle but inside its square', () => {
    const round = {
      id: 'round-1',
      width: 60,
      height: 60,
      shape: buildCircleShape()
    };

    const corner = evaluateStoredPlacement(round, { x: 3, y: 3 }, 2, []);
    const centre = evaluateStoredPlacement(round, { x: 30, y: 30 }, 2, []);

    expect(corner.isOutOfBounds).toBe(true);
    expect(centre.isOutOfBounds).toBe(false);
  });

  it('detects collision when candidate overlaps with an existing crop', () => {
    const existingCrop = buildCropPlacementItem({
      id: 'existing-1',
      position: { x: 50, y: 50 },
      vitalRadius: 20
    });

    const result = evaluateStoredPlacement(
      BED_DIMENSIONS,
      { x: 55, y: 50 },
      20,
      [existingCrop]
    );

    expect(result.hasCollision).toBe(true);
    expect(result.isOutOfBounds).toBe(false);
  });

  it('detects out of bounds when candidate is positioned outside bed edges', () => {
    const result = evaluateStoredPlacement(
      BED_DIMENSIONS,
      { x: 205, y: 50 },
      10,
      []
    );

    expect(result.isOutOfBounds).toBe(true);
    expect(result.hasCollision).toBe(false);
  });

  it('allows valid placement when inside bounds without collisions', () => {
    const existingCrop = buildCropPlacementItem({
      id: 'existing-1',
      position: { x: 20, y: 20 },
      vitalRadius: 10
    });

    const result = evaluateStoredPlacement(
      BED_DIMENSIONS,
      { x: 100, y: 50 },
      10,
      [existingCrop]
    );

    expect(result.hasCollision).toBe(false);
    expect(result.isOutOfBounds).toBe(false);
  });

  it('ignores the crop matching ignoreCropId when evaluating collisions', () => {
    const movingCrop = buildCropPlacementItem({
      id: 'moving-1',
      position: { x: 50, y: 50 },
      vitalRadius: 20
    });

    const result = evaluateStoredPlacement(
      BED_DIMENSIONS,
      { x: 52, y: 50 },
      20,
      [movingCrop],
      'moving-1'
    );

    expect(result.hasCollision).toBe(false);
  });
});

describe('batchCreateCrops', () => {
  it('submits a single batch place request with the draft ids and growth statuses', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 4, 10, 9, 30));
    mockedBatchPlace.mockResolvedValue({ data: [] });
    const items = [
      {
        id: 'draft-a',
        plantId: 'plant-a',
        position: { x: 10, y: 10 },
        growthStatus: 'planted' as const
      },
      {
        id: 'draft-b',
        plantId: 'plant-b',
        position: { x: 30, y: 30 },
        growthStatus: 'dead' as const
      }
    ];

    await batchCreateCrops(BED_ID, items);

    expect(mockedBatchPlace).toHaveBeenCalledTimes(1);
    expect(mockedBatchPlace).toHaveBeenCalledWith({
      bedId: BED_ID,
      items: [
        {
          id: 'draft-a',
          plantId: 'plant-a',
          position: { x: 10, y: 10 },
          growthStatus: 'planted',
          sownAt: '2026-05-10'
        },
        {
          id: 'draft-b',
          plantId: 'plant-b',
          position: { x: 30, y: 30 },
          growthStatus: 'dead',
          sownAt: '2026-05-10'
        }
      ]
    });
  });

  it('does not call the batch place service when items list is empty', async () => {
    await batchCreateCrops(BED_ID, []);

    expect(mockedBatchPlace).not.toHaveBeenCalled();
  });
});

describe('batchRemoveCrops', () => {
  it('sends removals by mistake without end day', async () => {
    mockedBatchRemove.mockResolvedValue();
    const crops = [
      buildCropPlacementItem({ id: 'crop-1', version: 2 }),
      buildCropPlacementItem({ id: 'crop-2', version: 5 })
    ];

    await batchRemoveCrops(
      crops.map((crop) => ({ id: crop.id, crop, removal: MISTAKE_REMOVAL }))
    );

    expect(mockedBatchRemove).toHaveBeenCalledTimes(1);
    expect(mockedBatchRemove).toHaveBeenCalledWith({
      items: [
        { id: 'crop-1', version: 2, reason: 'mistake' },
        { id: 'crop-2', version: 5, reason: 'mistake' }
      ]
    });
  });

  it('sends the end day of harvested and dead crops in the same batch', async () => {
    mockedBatchRemove.mockResolvedValue();
    const harvested = buildCropPlacementItem({ id: 'crop-1', version: 2 });
    const dead = buildCropPlacementItem({ id: 'crop-2', version: 5 });
    const mistake = buildCropPlacementItem({ id: 'crop-3', version: 7 });

    await batchRemoveCrops([
      {
        id: harvested.id,
        crop: harvested,
        removal: { reason: 'harvested', endedAt: '2026-12-06' }
      },
      {
        id: dead.id,
        crop: dead,
        removal: { reason: 'dead', endedAt: '2026-12-04' }
      },
      { id: mistake.id, crop: mistake, removal: MISTAKE_REMOVAL }
    ]);

    expect(mockedBatchRemove).toHaveBeenCalledWith({
      items: [
        {
          id: 'crop-1',
          version: 2,
          reason: 'harvested',
          endedAt: '2026-12-06'
        },
        { id: 'crop-2', version: 5, reason: 'dead', endedAt: '2026-12-04' },
        { id: 'crop-3', version: 7, reason: 'mistake' }
      ]
    });
  });

  it('does not call the batch remove service when the list is empty', async () => {
    await batchRemoveCrops([]);

    expect(mockedBatchRemove).not.toHaveBeenCalled();
  });
});

describe('batchUpdateCrops', () => {
  it('submits a single batch update request with move coordinates and versions', async () => {
    mockedBatchUpdate.mockResolvedValue({ data: [] });
    const moves = [
      { id: 'crop-1', version: 3, position: { x: 80, y: 40 } },
      { id: 'crop-2', version: 1, position: { x: 120, y: 40 } }
    ];

    await batchUpdateCrops(moves);

    expect(mockedBatchUpdate).toHaveBeenCalledTimes(1);
    expect(mockedBatchUpdate).toHaveBeenCalledWith({
      items: [
        { id: 'crop-1', version: 3, position: { x: 80, y: 40 } },
        { id: 'crop-2', version: 1, position: { x: 120, y: 40 } }
      ]
    });
  });

  it('defaults version to 0 when move item does not specify version', async () => {
    mockedBatchUpdate.mockResolvedValue({ data: [] });
    const moves = [{ id: 'crop-1', position: { x: 80, y: 40 } }];

    await batchUpdateCrops(moves);

    expect(mockedBatchUpdate).toHaveBeenCalledWith({
      items: [{ id: 'crop-1', version: 0, position: { x: 80, y: 40 } }]
    });
  });

  it('sends only the growth status when the crop did not move', async () => {
    mockedBatchUpdate.mockResolvedValue({ data: [] });

    await batchUpdateCrops([
      { id: 'crop-1', version: 3, growthStatus: 'harvested' }
    ]);

    expect(mockedBatchUpdate.mock.calls[0][0]).toStrictEqual({
      items: [{ id: 'crop-1', version: 3, growthStatus: 'harvested' }]
    });
  });

  it('merges position and growth status in one item per crop', async () => {
    mockedBatchUpdate.mockResolvedValue({ data: [] });

    await batchUpdateCrops([
      {
        id: 'crop-1',
        version: 1,
        position: { x: 20, y: 15 },
        growthStatus: 'growing'
      },
      { id: 'crop-2', version: 7, position: { x: 80, y: 30 } }
    ]);

    expect(mockedBatchUpdate.mock.calls[0][0]).toStrictEqual({
      items: [
        {
          id: 'crop-1',
          version: 1,
          position: { x: 20, y: 15 },
          growthStatus: 'growing'
        },
        { id: 'crop-2', version: 7, position: { x: 80, y: 30 } }
      ]
    });
  });

  it('does not call the batch update service when moves list is empty', async () => {
    await batchUpdateCrops([]);

    expect(mockedBatchUpdate).not.toHaveBeenCalled();
  });
});

describe('computeDuplicatePlacements', () => {
  it('places a duplicate clear of its original using a radius-based offset', () => {
    const crops = [
      buildCropPlacementItem({
        id: 'crop-1',
        bedId: BED_ID,
        plantId: 'plant-tomato',
        position: { x: 20, y: 20 },
        vitalRadius: 25
      })
    ];

    const result = computeDuplicatePlacements(crops, BED_DIMENSIONS);

    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({
      bedId: BED_ID,
      plantId: 'plant-tomato',
      vitalRadius: 25,
      position: { x: 71, y: 71 }
    });
  });

  it('relocates a duplicate inward when the default offset would leave the bed', () => {
    const crops = [
      buildCropPlacementItem({
        id: 'crop-edge',
        bedId: BED_ID,
        position: { x: 195, y: 95 },
        vitalRadius: 25
      })
    ];

    const result = computeDuplicatePlacements(crops, BED_DIMENSIONS);

    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({ position: { x: 144, y: 95 } });
  });

  it('omits crops when no collision-free position fits inside the bed', () => {
    const crops = [
      buildCropPlacementItem({
        id: 'crop-cramped',
        bedId: BED_ID,
        position: { x: 2, y: 2 },
        vitalRadius: 25
      })
    ];

    const result = computeDuplicatePlacements(crops, {
      id: 'bed-small',
      width: 5,
      height: 5,
      shape: { kind: 'rectangle' }
    });

    expect(result).toHaveLength(0);
  });

  it('keeps duplicates of a group from colliding with each other', () => {
    const crops = [
      buildCropPlacementItem({
        id: 'crop-a',
        bedId: BED_ID,
        plantId: 'p',
        position: { x: 40, y: 40 },
        vitalRadius: 25
      }),
      buildCropPlacementItem({
        id: 'crop-b',
        bedId: BED_ID,
        plantId: 'p',
        position: { x: 60, y: 40 },
        vitalRadius: 25
      })
    ];

    const result = computeDuplicatePlacements(crops, BED_DIMENSIONS, crops);

    expect(result).toHaveLength(2);
    const [first, second] = result;
    if (!first || !second) throw new Error('expected two placements');
    const distance = Math.hypot(
      first.position.x - second.position.x,
      first.position.y - second.position.y
    );
    expect(distance).toBeGreaterThanOrEqual(50);
  });

  it('keeps duplicates grouped by bed when crops belong to multiple beds', () => {
    const crops = [
      buildCropPlacementItem({
        id: 'crop-bed-1',
        bedId: 'bed-1',
        plantId: 'p1',
        position: { x: 10, y: 10 },
        vitalRadius: 25
      }),
      buildCropPlacementItem({
        id: 'crop-bed-2',
        bedId: 'bed-2',
        plantId: 'p2',
        position: { x: 20, y: 20 },
        vitalRadius: 25
      })
    ];

    const result = computeDuplicatePlacements(crops, BED_DIMENSIONS);

    expect(result).toHaveLength(2);
    expect(result.find((item) => item.bedId === 'bed-1')).toMatchObject({
      plantId: 'p1',
      position: { x: 61, y: 61 }
    });
    expect(result.find((item) => item.bedId === 'bed-2')).toMatchObject({
      plantId: 'p2',
      position: { x: 71, y: 71 }
    });
  });
});

describe('planting rules of a seedbed', () => {
  const SEEDBED = { ...BED_DIMENSIONS, bedType: 'seedbed' as const };
  const IN_GROUND = { ...BED_DIMENSIONS, bedType: 'in_ground' as const };
  const stored = buildCropPlacementItem({
    id: 'stored',
    bedId: BED_ID,
    position: { x: 50, y: 50 },
    vitalRadius: 20
  });
  const drafted = buildCropPlacementItem({
    id: 'drafted',
    bedId: BED_ID,
    position: { x: 80, y: 50 },
    vitalRadius: 20,
    isNew: true,
    version: 0
  });

  it('accepts a plant closer than its spacing', () => {
    expect(
      evaluateStoredPlacement(SEEDBED, { x: 55, y: 50 }, 20, [stored])
    ).toEqual({
      hasCollision: false,
      isOutOfBounds: false,
      isSamePosition: false
    });
  });

  it.each([
    ['a stored crop', { x: 50, y: 50 }],
    ['a crop of the draft', { x: 80, y: 50 }]
  ])('rejects the exact position of %s', (_, position) => {
    expect(
      evaluateStoredPlacement(SEEDBED, position, 20, [stored, drafted])
    ).toEqual({
      hasCollision: true,
      isOutOfBounds: false,
      isSamePosition: true
    });
  });

  it('still rejects a plant outside the outline', () => {
    expect(
      evaluateStoredPlacement(SEEDBED, { x: 250, y: 50 }, 20, []).isOutOfBounds
    ).toBe(true);
  });

  it('keeps the spacing in a bed in the ground', () => {
    expect(
      evaluateStoredPlacement(IN_GROUND, { x: 55, y: 50 }, 20, [stored])
    ).toEqual({
      hasCollision: true,
      isOutOfBounds: false,
      isSamePosition: false
    });
  });

  it('duplicates one centimetre away without the vital radius', () => {
    const result = computeDuplicatePlacements([stored], SEEDBED, [drafted]);

    expect(result[0].position).toEqual({ x: 51, y: 51 });
  });

  it('skips taken points when duplicating in a seedbed', () => {
    const neighbour = buildCropPlacementItem({
      ...drafted,
      position: { x: 51, y: 51 }
    });

    const result = computeDuplicatePlacements([stored], SEEDBED, [neighbour]);

    expect(result[0].position).toEqual({ x: 51, y: 50 });
  });

  it('duplicates beyond the spacing in a bed in the ground', () => {
    const result = computeDuplicatePlacements([stored], IN_GROUND);

    expect(result[0].position).toEqual({ x: 91, y: 91 });
  });
});
