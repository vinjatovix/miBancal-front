import { describe, expect, it } from 'vitest';

import {
  generateHexagonalHoleCandidates,
  HEX_STEP_CM,
  MAX_HEX_RING,
  placeHoleSeeds
} from '../../../../src/shared/utils/sowingHole/holeLayout';
import type { Coordinates } from '../../../../src/types/PlantInstance/PlantInstance';

const CENTER: Coordinates = { x: 50, y: 50 };

describe('generateHexagonalHoleCandidates', () => {
  it('generates exactly 37 candidates up to ring 3 with step 0.2 cm', () => {
    const candidates = generateHexagonalHoleCandidates(CENTER);

    expect(candidates).toHaveLength(37);
    expect(MAX_HEX_RING).toBe(3);
    expect(HEX_STEP_CM).toBeCloseTo(0.2, 5);
  });

  it('places the center as the first candidate at ring 0', () => {
    const candidates = generateHexagonalHoleCandidates(CENTER);

    expect(candidates[0]).toEqual(CENTER);
  });

  it('places the 6 immediate neighbors at distance 0.2 cm from center', () => {
    const candidates = generateHexagonalHoleCandidates(CENTER);
    const ring1 = candidates.slice(1, 7);

    expect(ring1).toHaveLength(6);
    for (const point of ring1) {
      const dist = Math.hypot(point.x - CENTER.x, point.y - CENTER.y);
      expect(dist).toBeCloseTo(0.2, 5);
    }
  });

  it('ensures distance between adjacent neighbors in ring 1 is 0.2 cm', () => {
    const candidates = generateHexagonalHoleCandidates(CENTER);
    const ring1 = candidates.slice(1, 7);

    for (let i = 0; i < 6; i += 1) {
      const p1 = ring1[i];
      const p2 = ring1[(i + 1) % 6];
      const dist = Math.hypot(p1.x - p2.x, p1.y - p2.y);
      expect(dist).toBeCloseTo(0.2, 5);
    }
  });
});

describe('placeHoleSeeds', () => {
  it('returns the first N candidates when all are free', () => {
    const expected = generateHexagonalHoleCandidates(CENTER).slice(0, 3);

    const result = placeHoleSeeds(CENTER, 3, () => true);

    expect(result).toEqual(expected);
  });

  it('skips occupied or out-of-bounds positions', () => {
    const candidates = generateHexagonalHoleCandidates(CENTER);
    const isOccupied = (p: Coordinates) =>
      (p.x === candidates[0].x && p.y === candidates[0].y) ||
      (p.x === candidates[1].x && p.y === candidates[1].y);

    const result = placeHoleSeeds(CENTER, 2, (point) => !isOccupied(point));

    expect(result).toHaveLength(2);
    expect(result?.[0]).toEqual(candidates[2]);
    expect(result?.[1]).toEqual(candidates[3]);
  });

  it('returns null when fewer than N positions are free', () => {
    let freeCount = 2;
    const result = placeHoleSeeds(CENTER, 4, () => {
      if (freeCount > 0) {
        freeCount -= 1;
        return true;
      }
      return false;
    });

    expect(result).toBeNull();
  });
});
