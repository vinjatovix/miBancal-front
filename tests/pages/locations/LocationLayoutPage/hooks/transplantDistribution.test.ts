import { describe, expect, it } from 'vitest';

import { distributeUnplacedStroke } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/unplacedStrokeDistribution';
import { HEX_STEP_CM } from '../../../../../src/shared/utils/sowingHole/holeLayout';
import { BRUSH_PATTERNS } from '../../../../../src/types/PlantInstance/brushSelectionTypes';
import {
  buildStrokeContext,
  STROKE_SEEDBED
} from '../../../../fixtures/placeManyFixtures';

describe('distribution of a transplant', () => {
  it('places a single crop with a tap in a row', () => {
    const tap = { x: 10, y: 20 };

    const { positions, unfitted } = distributeUnplacedStroke(
      buildStrokeContext([5, 5, 3]),
      BRUSH_PATTERNS.singleRow,
      { start: tap, current: tap }
    );

    expect([...positions]).toEqual([['crop-1', tap]]);
    expect(unfitted).toEqual(['crop-2', 'crop-3']);
  });

  it('places 1000 crops without error', () => {
    const { positions, unfitted } = distributeUnplacedStroke(
      buildStrokeContext(Array<number>(1000).fill(1)),
      BRUSH_PATTERNS.singleRow,
      { start: { x: 1, y: 20 }, current: { x: 199, y: 20 } }
    );

    expect(positions.size).toBe(67);
    expect(unfitted).toHaveLength(933);
  });

  it('places hexagonal rings around a point of a seedbed', () => {
    const centre = { x: 50, y: 20 };

    const { positions } = distributeUnplacedStroke(
      buildStrokeContext([5, 5], { bed: STROKE_SEEDBED }),
      BRUSH_PATTERNS.singleRow,
      { start: centre, current: centre }
    );

    const [first, second] = positions.values();
    expect(first).toEqual(centre);
    expect(Math.hypot(second.x - centre.x, second.y - centre.y)).toBeCloseTo(
      HEX_STEP_CM
    );
  });

  it.each([
    ['the start of a stroke of less than 2 cm', 11.9, 10],
    ['the end of a stroke of 2 cm', 12, 12]
  ])('centres the rings on %s', (_name, end, centre) => {
    const { positions } = distributeUnplacedStroke(
      buildStrokeContext([5], { bed: STROKE_SEEDBED }),
      BRUSH_PATTERNS.singleRow,
      { start: { x: 10, y: 20 }, current: { x: end, y: 20 } }
    );

    expect(positions.get('crop-1')).toEqual({ x: centre, y: 20 });
  });
});
