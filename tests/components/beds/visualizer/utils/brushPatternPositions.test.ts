import { describe, expect, it } from 'vitest';

import { calculateDirectrix } from '../../../../../src/components/beds/visualizer/utils/brushGeometry';
import { brushPatternPositions } from '../../../../../src/components/beds/visualizer/utils/brushPatternPositions';

const POINT = { x: 50, y: 50 };
const STILL = calculateDirectrix(POINT, POINT);

describe('brushPatternPositions', () => {
  it.each([
    ['individual', [{ x: 50, y: 50 }]],
    ['single-row', [{ x: 50, y: 50 }]],
    [
      'double-row',
      [
        { x: 50, y: 70.5 },
        { x: 50, y: 29.5 }
      ]
    ]
  ] as const)('returns the click positions of %s', (pattern, expected) => {
    expect(brushPatternPositions(pattern, STILL, 40)).toEqual(expected);
  });

  it('shifts the staggered triangle position down by half the row height', () => {
    const positions = brushPatternPositions('staggered-triangle', STILL, 40);

    expect(positions).toHaveLength(1);
    expect(positions[0]?.x).toBeCloseTo(50);
    expect(positions[0]?.y).toBeCloseTo(50 + (41 * Math.sqrt(3)) / 4);
  });

  it('places the individual pattern at the directrix end', () => {
    const directrix = calculateDirectrix({ x: 0, y: 0 }, { x: 40, y: 0 });

    expect(brushPatternPositions('individual', directrix, 40)).toEqual([
      { x: 40, y: 0 }
    ]);
  });

  it('spaces a single row by the step spacing', () => {
    const directrix = calculateDirectrix({ x: 0, y: 0 }, { x: 82, y: 0 });

    const positions = brushPatternPositions('single-row', directrix, 40);

    expect(positions.map((position) => position.x)).toEqual([0, 41, 82]);
  });

  it('uses the default step spacing without a plant spacing', () => {
    expect(brushPatternPositions('double-row', STILL)).toEqual([
      { x: 50, y: 65.5 },
      { x: 50, y: 34.5 }
    ]);
  });
});
