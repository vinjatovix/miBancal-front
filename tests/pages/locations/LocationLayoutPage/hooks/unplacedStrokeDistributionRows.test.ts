import { describe, expect, it } from 'vitest';

import type { Point } from '../../../../../src/components/beds/layout/utils/layoutGeometry';
import { TRANSPLANT_CONFLICTS } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/transplantDistribution';
import {
  distributeUnplacedStroke,
  type UnplacedStroke
} from '../../../../../src/pages/locations/LocationLayoutPage/hooks/unplacedStrokeDistribution';
import {
  BRUSH_PATTERNS,
  type BrushPatternType
} from '../../../../../src/types/PlantInstance/brushSelectionTypes';
import { buildStrokeContext } from '../../../../fixtures/placeManyFixtures';

const RIGHTWARDS = { start: { x: 20, y: 50 }, current: { x: 180, y: 50 } };
const LEFTWARDS = { start: { x: 180, y: 50 }, current: { x: 20, y: 50 } };
const DIAGONAL_30 = {
  start: { x: 40, y: 20 },
  current: { x: 40 + 100 * Math.cos(Math.PI / 6), y: 70 }
};
const TAP = { start: { x: 50, y: 50 }, current: { x: 50, y: 50 } };
const FOUR_CROPS = [5, 5, 5, 5];
const STEP = 11;

function place(
  pattern: BrushPatternType,
  stroke: UnplacedStroke,
  radii: readonly number[] = FOUR_CROPS
) {
  return distributeUnplacedStroke(buildStrokeContext(radii), pattern, stroke);
}

function alongStroke(
  points: Iterable<Point>,
  { start, current }: UnplacedStroke
) {
  const length = Math.hypot(current.x - start.x, current.y - start.y);
  const unit = {
    x: (current.x - start.x) / length,
    y: (current.y - start.y) / length
  };
  return [...points].map((point) => {
    const dx = point.x - start.x;
    const dy = point.y - start.y;
    return {
      advance: dx * unit.x + dy * unit.y,
      right: dy * unit.x - dx * unit.y
    };
  });
}

const STROKES = [
  ['to the right', RIGHTWARDS],
  ['to the left', LEFTWARDS],
  ['at 30 degrees', DIAGONAL_30]
] as const;

describe('distributeUnplacedStroke in two rows', () => {
  it('separates the crops by twice the largest pending radius plus one centimetre', () => {
    const { positions } = place(
      BRUSH_PATTERNS.doubleRow,
      RIGHTWARDS,
      [3, 10, 5]
    );

    expect([...positions.values()]).toEqual([
      { x: 20, y: 39.5 },
      { x: 20, y: 60.5 },
      { x: 41, y: 39.5 }
    ]);
  });

  it.each(STROKES)(
    'follows a double row %s, with the left of the stroke first',
    (_direction, stroke) => {
      const { positions } = place(BRUSH_PATTERNS.doubleRow, stroke);

      const placed = alongStroke(positions.values(), stroke);
      expect([...positions.keys()]).toEqual([
        'crop-1',
        'crop-2',
        'crop-3',
        'crop-4'
      ]);
      [0, 0, STEP, STEP].forEach((advance, index) =>
        expect(placed[index].advance).toBeCloseTo(advance, 3)
      );
      [-1, 1, -1, 1].forEach((side, index) =>
        expect(placed[index].right).toBeCloseTo((side * STEP) / 2, 3)
      );
    }
  );

  it.each(STROKES)(
    'follows the advance of a staggered stroke %s',
    (_direction, stroke) => {
      const { positions } = place(BRUSH_PATTERNS.staggeredTriangle, stroke);

      const placed = alongStroke(positions.values(), stroke);
      expect(placed).toHaveLength(4);
      placed.forEach(({ advance }, index) =>
        expect(advance).toBeCloseTo((index * STEP) / 2, 3)
      );
    }
  );

  it('omits the row outside the bed and fills the one inside', () => {
    const { positions, omitted, unfitted } = place(
      BRUSH_PATTERNS.doubleRow,
      { start: { x: 20, y: 2 }, current: { x: 180, y: 2 } },
      [5, 5, 5]
    );

    expect([...positions.values()]).toEqual([
      { x: 20, y: 7.5 },
      { x: 31, y: 7.5 },
      { x: 42, y: 7.5 }
    ]);
    expect(omitted).toEqual(
      [20, 31, 42].map((x) => ({
        position: { x, y: -3.5 },
        vitalRadius: 5,
        conflict: TRANSPLANT_CONFLICTS.outOfBounds
      }))
    );
    expect(unfitted).toEqual([]);
  });

  it.each([
    [BRUSH_PATTERNS.doubleRow, 2],
    [BRUSH_PATTERNS.staggeredTriangle, 1]
  ])('gives a tap of %s %i positions', (pattern, expected) => {
    const { positions, unfitted } = place(pattern, TAP);

    expect(positions.size).toBe(expected);
    expect(unfitted).toHaveLength(FOUR_CROPS.length - expected);
  });
});
