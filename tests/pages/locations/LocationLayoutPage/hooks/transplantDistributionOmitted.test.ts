import { describe, expect, it } from 'vitest';

import {
  distributeOnRow,
  distributeTransplant,
  TRANSPLANT_CONFLICTS,
  TRANSPLANT_GESTURES
} from '../../../../../src/pages/locations/LocationLayoutPage/hooks/transplantDistribution';
import { SEEDBED_TYPE } from '../../../../../src/types/Bed/Bed';
import type { PlantingBed } from '../../../../../src/types/PlantInstance/plantPlacementTypes';
import { buildRectangleShape } from '../../../../fixtures/beds/buildBedShape';
import { omitKeys } from '../../../../fixtures/omitKeys';
import { buildCropPlacementItem } from '../../../../fixtures/plantInstances/buildPlantInstance';

const BED: PlantingBed = {
  id: 'bed-1',
  width: 100,
  height: 40,
  shape: buildRectangleShape(),
  bedType: 'raised_bed'
};
const SEEDBED: PlantingBed = { ...BED, bedType: SEEDBED_TYPE };

function pending(id: string, vitalRadius: number) {
  return omitKeys(buildCropPlacementItem({ id, vitalRadius }), ['position']);
}

function existingAt(x: number) {
  return buildCropPlacementItem({
    id: 'existing',
    bedId: BED.id,
    position: { x, y: 20 },
    vitalRadius: 5
  });
}

describe('omitted positions of a distribution', () => {
  it('reports the colliding positions tried on a row with the radius of the crop that tried them', () => {
    const result = distributeTransplant({
      bed: BED,
      destinationCrops: [existingAt(19)],
      placed: [],
      pending: [pending('a', 5), pending('b', 3)],
      gesture: { kind: TRANSPLANT_GESTURES.point, at: { x: 10, y: 20 } }
    });

    expect(result.omitted).toEqual([
      {
        position: { x: 10, y: 20 },
        vitalRadius: 5,
        conflict: TRANSPLANT_CONFLICTS.collision
      },
      {
        position: { x: 21, y: 20 },
        vitalRadius: 5,
        conflict: TRANSPLANT_CONFLICTS.collision
      }
    ]);
    expect(result.positions.get('a')).toEqual({ x: 32, y: 20 });
  });

  it('reports the radius of the second crop when it is the one that tries', () => {
    const result = distributeTransplant({
      bed: BED,
      destinationCrops: [existingAt(24)],
      placed: [],
      pending: [pending('a', 5), pending('b', 3)],
      gesture: { kind: TRANSPLANT_GESTURES.point, at: { x: 10, y: 20 } }
    });

    expect(result.omitted).toEqual([
      {
        position: { x: 19, y: 20 },
        vitalRadius: 3,
        conflict: TRANSPLANT_CONFLICTS.collision
      },
      {
        position: { x: 26, y: 20 },
        vitalRadius: 3,
        conflict: TRANSPLANT_CONFLICTS.collision
      }
    ]);
  });

  it('reports the conflicting positions tried in the rings', () => {
    const result = distributeTransplant({
      bed: SEEDBED,
      destinationCrops: [existingAt(50)],
      placed: [],
      pending: [pending('a', 5)],
      gesture: { kind: TRANSPLANT_GESTURES.point, at: { x: 50, y: 20 } }
    });

    expect(result.positions.size).toBe(1);
    expect(result.omitted).toEqual([
      {
        position: { x: 50, y: 20 },
        vitalRadius: 5,
        conflict: TRANSPLANT_CONFLICTS.collision
      }
    ]);
  });

  it('leaves out the positions that remain when no crop is pending', () => {
    const result = distributeTransplant({
      bed: SEEDBED,
      destinationCrops: [],
      placed: [],
      pending: [pending('a', 5)],
      gesture: { kind: TRANSPLANT_GESTURES.point, at: { x: 50, y: 20 } }
    });

    expect(result.positions.size).toBe(1);
    expect(result.omitted).toEqual([]);
  });

  it('tries only the first position on a row without length', () => {
    const result = distributeOnRow(
      {
        bed: BED,
        destinationCrops: [existingAt(10)],
        placed: [],
        pending: [pending('a', 5), pending('b', 5)]
      },
      { origin: { x: 10, y: 20 }, direction: { x: 1, y: 0 }, limit: 0 }
    );

    expect(result.positions.size).toBe(0);
    expect(result.omitted).toHaveLength(1);
    expect(result.unfitted).toEqual(['a', 'b']);
  });

  it('stops a transplant row at the first position outside the bed', () => {
    const result = distributeTransplant({
      bed: BED,
      destinationCrops: [],
      placed: [],
      pending: ['a', 'b', 'c', 'd'].map((id) => pending(id, 20)),
      gesture: { kind: TRANSPLANT_GESTURES.point, at: { x: 30, y: 20 } }
    });

    expect([...result.positions.keys()]).toEqual(['a', 'b']);
    expect(result.unfitted).toEqual(['c', 'd']);
    expect(result.omitted).toEqual([
      {
        position: { x: 112, y: 20 },
        vitalRadius: 20,
        conflict: TRANSPLANT_CONFLICTS.outOfBounds
      }
    ]);
  });
});
