import { describe, expect, it } from 'vitest';

import { holeHitPolygon } from '../../../../src/shared/utils/sowingHole/holeHitArea';
import type { Coordinates } from '../../../../src/types/PlantInstance/PlantInstance';

const CENTER: Coordinates = { x: 10, y: 10 };
const SIDES = 24;

function distance(a: Coordinates, b: Coordinates): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

describe('holeHitPolygon', () => {
  it('returns a 24-gon circumscribed to the hit circle without neighbours', () => {
    const radius = 12;

    const polygon = holeHitPolygon(CENTER, [], radius);

    expect(polygon).toHaveLength(SIDES);
    for (const vertex of polygon) {
      expect(distance(vertex, CENTER)).toBeCloseTo(
        radius / Math.cos(Math.PI / SIDES),
        9
      );
    }
  });

  it('keeps every vertex on the side of its own hole', () => {
    const neighbor = { x: 14, y: 10 };

    const polygon = holeHitPolygon(CENTER, [neighbor], 12);

    for (const vertex of polygon) {
      expect(distance(vertex, CENTER)).toBeLessThanOrEqual(
        distance(vertex, neighbor) + 1e-9
      );
    }
  });

  it('ignores a neighbour at the same position', () => {
    expect(holeHitPolygon(CENTER, [CENTER], 12)).toEqual(
      holeHitPolygon(CENTER, [], 12)
    );
  });

  it('ignores a neighbour at twice the hit radius or farther', () => {
    expect(holeHitPolygon(CENTER, [{ x: 34, y: 10 }], 12)).toEqual(
      holeHitPolygon(CENTER, [], 12)
    );
  });
});
