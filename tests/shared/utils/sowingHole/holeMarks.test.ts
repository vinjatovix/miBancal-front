import { describe, expect, it } from 'vitest';

import {
  groupHoleMarks,
  HOLE_MARK_COUNT_FONT_CM,
  HOLE_MARK_RADIUS_CM,
  holeHitRadiusCm,
  isHoleCountVisible,
  isOnCropMark
} from '../../../../src/shared/utils/sowingHole/holeMarks';
import { buildCropPlacementItem } from '../../../fixtures/plantInstances/buildPlantInstance';

const BED_ID = '00000000-0000-4000-8000-000000000001';
const HOLE_ID = '00000000-0000-4000-8000-000000000002';

describe('groupHoleMarks', () => {
  it('puts crops without holeId in loose', () => {
    const looseCrop = buildCropPlacementItem({
      id: 'loose-1',
      bedId: BED_ID,
      holeId: undefined
    });

    const result = groupHoleMarks([looseCrop]);

    expect(result.loose).toHaveLength(1);
    expect(result.loose[0].id).toBe('loose-1');
    expect(result.marks).toEqual([]);
  });

  it('chains seeds with the same holeId within 1 cm into a single mark with centroid', () => {
    const crops = [
      buildCropPlacementItem({
        id: 'c1',
        bedId: BED_ID,
        holeId: HOLE_ID,
        position: { x: 10.0, y: 10.0 }
      }),
      buildCropPlacementItem({
        id: 'c2',
        bedId: BED_ID,
        holeId: HOLE_ID,
        position: { x: 10.4, y: 10.0 }
      }),
      buildCropPlacementItem({
        id: 'c3',
        bedId: BED_ID,
        holeId: HOLE_ID,
        position: { x: 10.8, y: 10.0 }
      })
    ];

    const result = groupHoleMarks(crops);

    expect(result.loose).toEqual([]);
    expect(result.marks).toHaveLength(1);
    expect(result.marks[0].count).toBe(3);
    expect(result.marks[0].holeId).toBe(HOLE_ID);
    expect(result.marks[0].position.x).toBeCloseTo(10.4, 5);
    expect(result.marks[0].position.y).toBeCloseTo(10.0, 5);
  });

  it('separates a seed farther than 1 cm into its own mark', () => {
    const crops = [
      buildCropPlacementItem({
        id: 'c1',
        bedId: BED_ID,
        holeId: HOLE_ID,
        position: { x: 10.0, y: 10.0 }
      }),
      buildCropPlacementItem({
        id: 'c2',
        bedId: BED_ID,
        holeId: HOLE_ID,
        position: { x: 10.2, y: 10.0 }
      }),
      buildCropPlacementItem({
        id: 'c3',
        bedId: BED_ID,
        holeId: HOLE_ID,
        position: { x: 20.0, y: 10.0 }
      })
    ];

    const result = groupHoleMarks(crops);

    expect(result.loose).toEqual([]);
    expect(result.marks).toHaveLength(2);
    const counts = result.marks.map((m) => m.count).sort((a, b) => a - b);
    expect(counts).toEqual([1, 2]);
  });
});

describe('hole mark size', () => {
  it('draws every mark with a fixed 3 cm diameter', () => {
    expect(HOLE_MARK_RADIUS_CM).toBe(1.5);
  });

  it('writes the seed count with a 1.6 cm body', () => {
    expect(HOLE_MARK_COUNT_FONT_CM).toBeCloseTo(1.6, 10);
  });
});

describe('isHoleCountVisible', () => {
  it.each([5, 10])('shows the count at %s px per cm', (pxPerCm) => {
    expect(isHoleCountVisible(pxPerCm)).toBe(true);
  });

  it.each([4.99, 0, -1, Number.NaN, Number.POSITIVE_INFINITY])(
    'hides the count at %s px per cm',
    (pxPerCm) => {
      expect(isHoleCountVisible(pxPerCm)).toBe(false);
    }
  );
});

describe('holeHitRadiusCm', () => {
  it('keeps a 12 px radius when the mark is small on screen', () => {
    expect(holeHitRadiusCm(1)).toBe(12);
  });

  it('uses the mark radius when the mark is larger than 24 px', () => {
    expect(holeHitRadiusCm(10)).toBe(1.5);
  });

  it.each([0, Number.NaN, Number.POSITIVE_INFINITY])(
    'falls back to the mark radius at %s px per cm',
    (pxPerCm) => {
      expect(holeHitRadiusCm(pxPerCm)).toBe(1.5);
    }
  );
});

describe('isOnCropMark', () => {
  const seedAt = (x: number, overrides = {}) =>
    buildCropPlacementItem({
      id: `seed-${x}`,
      bedId: BED_ID,
      holeId: HOLE_ID,
      position: { x, y: 10 },
      ...overrides
    });
  const hole = [seedAt(10), seedAt(10.8)];

  it.each([
    ['the edge of the mark', 10.4 + HOLE_MARK_RADIUS_CM - 0.01, true],
    ['a point off the mark', 10.4 + HOLE_MARK_RADIUS_CM + 0.01, false]
  ])('measures %s from the centre of the hole', (_label, x, isOn) => {
    expect(isOnCropMark({ x, y: 10 }, hole)).toBe(isOn);
  });

  it('covers the crops without a hole', () => {
    const loose = seedAt(10, { holeId: undefined });

    expect(isOnCropMark({ x: 11, y: 10 }, [loose])).toBe(true);
  });
});
