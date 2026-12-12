import { describe, expect, it } from 'vitest';

import {
  ringOffsets,
  spiralCandidates,
  spiralStep
} from '../../../../src/shared/utils/bedDuplication/spiralCandidates';

describe('spiralStep', () => {
  it('uses the larger side plus the 1 cm clearance', () => {
    expect(spiralStep(80, 120)).toBe(121);
  });
});

describe('ringOffsets', () => {
  it.each([1, 2, 3, 5])('has 8 * k points in ring %i', (ring) => {
    expect(ringOffsets(ring, 10)).toHaveLength(8 * ring);
  });

  it('orders every ring by growing distance to the origin', () => {
    const distances = ringOffsets(3, 10).map(({ dx, dy }) =>
      Math.hypot(dx, dy)
    );

    expect(distances).toEqual([...distances].sort((a, b) => a - b));
  });

  it('scales the offsets with the step', () => {
    const offsets = ringOffsets(1, 101);

    expect(
      offsets.every(({ dx, dy }) => dx % 101 === 0 && dy % 101 === 0)
    ).toBe(true);
  });
});

describe('spiralCandidates', () => {
  it('walks the rings in order and is deterministic', () => {
    const first = [...spiralCandidates(10, 3)];
    const second = [...spiralCandidates(10, 3)];

    expect(first).toEqual(second);
    expect(first).toHaveLength(8 + 16 + 24);
    expect(first.slice(0, 8).map(({ dx, dy }) => ({ dx, dy }))).toEqual([
      ...ringOffsets(1, 10)
    ]);
    expect(first.map(({ ring }) => ring)).toEqual([
      ...Array(8).fill(1),
      ...Array(16).fill(2),
      ...Array(24).fill(3)
    ]);
  });

  it('never yields the origin', () => {
    expect(
      [...spiralCandidates(10, 4)].some(({ dx, dy }) => dx === 0 && dy === 0)
    ).toBe(false);
  });
});
