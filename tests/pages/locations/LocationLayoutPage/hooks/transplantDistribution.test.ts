import { describe, expect, it } from 'vitest';

import { distributeTransplant } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/transplantDistribution';
import { HEX_STEP_CM } from '../../../../../src/shared/utils/sowingHole/holeLayout';
import type { PlantingBed } from '../../../../../src/types/PlantInstance/plantPlacementTypes';
import { omitKeys } from '../../../../fixtures/omitKeys';
import { buildCropPlacementItem } from '../../../../fixtures/plantInstances/buildPlantInstance';

const BED: PlantingBed = {
  id: 'bed-1',
  width: 100,
  height: 40,
  shape: { kind: 'rectangle' },
  bedType: 'raised_bed'
};
const SEEDBED: PlantingBed = { ...BED, id: 'seedbed-1', bedType: 'seedbed' };

function pending(id: string, vitalRadius: number) {
  return omitKeys(buildCropPlacementItem({ id, vitalRadius }), ['position']);
}

function xs(positions: ReadonlyMap<string, { x: number; y: number }>) {
  return [...positions.values()].map((point) => point.x);
}

describe('distributeTransplant in a bed or a pot', () => {
  it('places a row along the local x axis with a 1 cm margin', () => {
    const result = distributeTransplant({
      bed: BED,
      destinationCrops: [],
      placed: [],
      pending: [pending('a', 5), pending('b', 5), pending('c', 3)],
      gesture: { kind: 'point', at: { x: 10, y: 20 } }
    });

    expect(xs(result.positions)).toEqual([10, 21, 30]);
    expect(result.unfitted).toEqual([]);
  });

  it('places the row along a line up to its end', () => {
    const result = distributeTransplant({
      bed: BED,
      destinationCrops: [],
      placed: [],
      pending: [pending('a', 5), pending('b', 5), pending('c', 5)],
      gesture: { kind: 'line', from: { x: 10, y: 20 }, to: { x: 25, y: 20 } }
    });

    expect(xs(result.positions)).toEqual([10, 21]);
    expect(result.unfitted).toEqual(['c']);
  });

  it('keeps the crops that do not fit as unfitted', () => {
    const result = distributeTransplant({
      bed: BED,
      destinationCrops: [],
      placed: [],
      pending: [pending('a', 20), pending('b', 20), pending('c', 20)],
      gesture: { kind: 'point', at: { x: 30, y: 20 } }
    });

    expect([...result.positions.keys()]).toEqual(['a', 'b']);
    expect(result.unfitted).toEqual(['c']);
  });

  it('skips a candidate that collides with a crop of the destination', () => {
    const result = distributeTransplant({
      bed: BED,
      destinationCrops: [
        buildCropPlacementItem({
          id: 'existing',
          bedId: BED.id,
          position: { x: 21, y: 20 },
          vitalRadius: 5
        })
      ],
      placed: [],
      pending: [pending('a', 5), pending('b', 5)],
      gesture: { kind: 'point', at: { x: 10, y: 20 } }
    });

    expect(result.positions.get('a')).toEqual({ x: 10, y: 20 });
    expect(result.positions.get('b')?.x).toBeGreaterThan(31);
  });

  it('skips a candidate taken by a crop already placed in this transplant', () => {
    const result = distributeTransplant({
      bed: BED,
      destinationCrops: [],
      placed: [
        buildCropPlacementItem({
          id: 'placed',
          bedId: 'source',
          position: { x: 10, y: 20 },
          vitalRadius: 5
        })
      ],
      pending: [pending('a', 5)],
      gesture: { kind: 'point', at: { x: 10, y: 20 } }
    });

    expect(result.positions.get('a')).toEqual({ x: 21, y: 20 });
  });

  it('places 1000 crops without error', () => {
    const many = Array.from({ length: 1000 }, (_, index) =>
      pending(`crop-${index}`, 1)
    );

    const result = distributeTransplant({
      bed: BED,
      destinationCrops: [],
      placed: [],
      pending: many,
      gesture: { kind: 'point', at: { x: 1, y: 20 } }
    });

    expect(result.positions.size + result.unfitted.length).toBe(1000);
  });
});

describe('distributeTransplant in a seedbed', () => {
  it('places hexagonal rings around the point', () => {
    const result = distributeTransplant({
      bed: SEEDBED,
      destinationCrops: [],
      placed: [],
      pending: [pending('a', 5), pending('b', 5)],
      gesture: { kind: 'point', at: { x: 50, y: 20 } }
    });

    const [first, second] = [...result.positions.values()];
    expect(first).toEqual({ x: 50, y: 20 });
    expect(Math.hypot(second.x - 50, second.y - 20)).toBeCloseTo(HEX_STEP_CM);
  });

  it('centres the rings on the end of a line', () => {
    const result = distributeTransplant({
      bed: SEEDBED,
      destinationCrops: [],
      placed: [],
      pending: [pending('a', 5)],
      gesture: { kind: 'line', from: { x: 10, y: 20 }, to: { x: 60, y: 20 } }
    });

    expect(result.positions.get('a')).toEqual({ x: 60, y: 20 });
  });

  it('treats the same point as a collision and 0.2 cm as free', () => {
    const result = distributeTransplant({
      bed: SEEDBED,
      destinationCrops: [
        buildCropPlacementItem({
          id: 'existing',
          bedId: SEEDBED.id,
          position: { x: 50, y: 20 },
          vitalRadius: 5
        })
      ],
      placed: [],
      pending: [pending('a', 5)],
      gesture: { kind: 'point', at: { x: 50, y: 20 } }
    });

    const point = result.positions.get('a');
    expect(point).toBeDefined();
    expect(Math.hypot((point?.x ?? 0) - 50, (point?.y ?? 0) - 20)).toBeCloseTo(
      HEX_STEP_CM
    );
  });

  it('keeps the crops beyond the last ring as unfitted', () => {
    const many = Array.from({ length: 40 }, (_, index) =>
      pending(`seed-${index}`, 1)
    );

    const result = distributeTransplant({
      bed: SEEDBED,
      destinationCrops: [],
      placed: [],
      pending: many,
      gesture: { kind: 'point', at: { x: 50, y: 20 } }
    });

    expect(result.positions.size).toBe(37);
    expect(result.unfitted).toHaveLength(3);
  });
});
