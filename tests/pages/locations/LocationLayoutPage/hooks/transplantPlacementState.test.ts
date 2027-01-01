import { describe, expect, it } from 'vitest';

import {
  initialPlacement,
  placeWithStroke,
  type TransplantPlacementContext
} from '../../../../../src/pages/locations/LocationLayoutPage/hooks/transplantPlacementState';
import { distributeUnplacedStroke } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/unplacedStrokeDistribution';
import { BRUSH_PATTERNS } from '../../../../../src/types/PlantInstance/brushSelectionTypes';
import {
  buildStrokeContext,
  buildUnplacedCrops,
  STROKE_BED
} from '../../../../fixtures/placeManyFixtures';

const PATTERNS = Object.values(BRUSH_PATTERNS);
const RADII = Array<number>(12).fill(5);
const STROKE = { start: { x: 10, y: 50 }, current: { x: 60, y: 50 } };
const context: TransplantPlacementContext = {
  bed: STROKE_BED,
  destinationCrops: [],
  items: buildUnplacedCrops(RADII)
};

describe('placeWithStroke', () => {
  it.each(PATTERNS)(
    'gives the positions of the unplaced crops in %s',
    (pattern) => {
      const expected = distributeUnplacedStroke(
        buildStrokeContext(RADII),
        pattern,
        STROKE
      );

      const state = placeWithStroke(
        initialPlacement(context.items),
        context,
        pattern,
        STROKE
      );

      expect(state.positions.size).toBeGreaterThan(0);
      expect(state.positions).toEqual(expected.positions);
      expect(state.pending).toEqual(expected.unfitted);
    }
  );

  it.each(PATTERNS)(
    'keeps a second stroke in %s away from the first one',
    (pattern) => {
      const first = placeWithStroke(
        initialPlacement(context.items),
        context,
        pattern,
        STROKE
      );

      const second = placeWithStroke(first, context, pattern, {
        start: { x: 15, y: 50 },
        current: { x: 190, y: 50 }
      });

      expect(second.positions.size).toBeGreaterThan(first.positions.size);
      expect([...second.positions]).toEqual(
        expect.arrayContaining([...first.positions])
      );
      expect(second.conflicts.size).toBe(0);
    }
  );

  it('changes nothing when every crop is placed', () => {
    const [crop] = context.items;
    const single = { ...context, items: [crop] };
    const placed = placeWithStroke(
      initialPlacement(single.items),
      single,
      BRUSH_PATTERNS.individual,
      STROKE
    );

    expect(
      placeWithStroke(placed, single, BRUSH_PATTERNS.individual, {
        start: { x: 150, y: 50 },
        current: { x: 150, y: 50 }
      })
    ).toEqual(placed);
  });
});
