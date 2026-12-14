import { describe, expect, it } from 'vitest';

import { generateHoleOffsets } from '../../../../src/shared/utils/sowingHole/holeOffsets';

describe('generateHoleOffsets', () => {
  it('returns single point at origin for 1 seed', () => {
    const offsets = generateHoleOffsets(1);

    expect(offsets).toEqual([{ x: 0, y: 0 }]);
  });

  it('returns points within 1 cm of the centroid for 4 seeds', () => {
    const offsets = generateHoleOffsets(4);

    expect(offsets).toHaveLength(4);
    for (const point of offsets) {
      const distance = Math.hypot(point.x, point.y);
      expect(distance).toBeLessThanOrEqual(1);
    }
  });

  it.each([2, 3, 4, 5, 8, 12, 20])(
    'has centroid at (0, 0) with tolerance 0.01 for %i seeds',
    (count) => {
      const offsets = generateHoleOffsets(count);
      const sumX = offsets.reduce((acc, p) => acc + p.x, 0);
      const sumY = offsets.reduce((acc, p) => acc + p.y, 0);
      const centroidX = sumX / count;
      const centroidY = sumY / count;

      expect(Math.hypot(centroidX, centroidY)).toBeLessThan(0.01);
    }
  );

  it('ensures distance between any pair of seeds is at most 1 cm', () => {
    const offsets = generateHoleOffsets(6);

    expect(offsets).toHaveLength(6);
    for (let i = 0; i < offsets.length; i += 1) {
      for (let j = i + 1; j < offsets.length; j += 1) {
        const p1 = offsets[i];
        const p2 = offsets[j];
        const dist = Math.hypot(p1.x - p2.x, p1.y - p2.y);
        expect(dist).toBeLessThanOrEqual(1);
      }
    }
  });
});
