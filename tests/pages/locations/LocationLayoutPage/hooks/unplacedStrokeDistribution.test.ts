import { describe, expect, it } from 'vitest';

import { TRANSPLANT_CONFLICTS } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/transplantDistribution';
import { distributeUnplacedStroke } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/unplacedStrokeDistribution';
import { BRUSH_PATTERNS } from '../../../../../src/types/PlantInstance/brushSelectionTypes';
import { buildCircleShape } from '../../../../fixtures/beds/buildBedShape';
import {
  buildStrokeContext,
  STROKE_BED,
  STROKE_SEEDBED
} from '../../../../fixtures/placeManyFixtures';
import { buildCropPlacementItem } from '../../../../fixtures/plantInstances/buildPlantInstance';

const ROW_PATTERNS = [
  BRUSH_PATTERNS.singleRow,
  BRUSH_PATTERNS.doubleRow,
  BRUSH_PATTERNS.staggeredTriangle
];
const LONG_STROKE = { start: { x: 10, y: 50 }, current: { x: 190, y: 50 } };
const TAP = { start: { x: 50, y: 50 }, current: { x: 50, y: 50 } };

function existingAt(x: number, vitalRadius = 5) {
  return buildCropPlacementItem({
    id: 'existing',
    bedId: STROKE_BED.id,
    position: { x, y: 50 },
    vitalRadius
  });
}

describe('distributeUnplacedStroke in a single row', () => {
  it('gives six crops a position each, in list order from the start of the stroke', () => {
    const { positions, unfitted } = distributeUnplacedStroke(
      buildStrokeContext([5, 5, 5, 5, 5, 5]),
      BRUSH_PATTERNS.singleRow,
      LONG_STROKE
    );

    expect([...positions]).toEqual([
      ['crop-1', { x: 10, y: 50 }],
      ['crop-2', { x: 21, y: 50 }],
      ['crop-3', { x: 32, y: 50 }],
      ['crop-4', { x: 43, y: 50 }],
      ['crop-5', { x: 54, y: 50 }],
      ['crop-6', { x: 65, y: 50 }]
    ]);
    expect(unfitted).toEqual([]);
  });

  it('separates neighbours by the sum of their radii plus one centimetre', () => {
    const { positions } = distributeUnplacedStroke(
      buildStrokeContext([5, 10, 3]),
      BRUSH_PATTERNS.singleRow,
      LONG_STROKE
    );

    expect([...positions.values()].map(({ x }) => x)).toEqual([10, 26, 40]);
  });

  it('omits a conflicting position and moves the same crop to the next one', () => {
    const { positions, omitted } = distributeUnplacedStroke(
      buildStrokeContext([5, 5], { destinationCrops: [existingAt(21)] }),
      BRUSH_PATTERNS.singleRow,
      LONG_STROKE
    );

    expect(omitted.map(({ position }) => position)).toEqual([{ x: 21, y: 50 }]);
    expect([...positions]).toEqual([
      ['crop-1', { x: 10, y: 50 }],
      ['crop-2', { x: 32, y: 50 }]
    ]);
  });

  it('places the first four crops when only four fit', () => {
    const { positions, unfitted } = distributeUnplacedStroke(
      buildStrokeContext([5, 5, 5, 5, 5, 5]),
      BRUSH_PATTERNS.singleRow,
      { start: { x: 10, y: 50 }, current: { x: 45, y: 50 } }
    );

    expect([...positions.keys()]).toEqual([
      'crop-1',
      'crop-2',
      'crop-3',
      'crop-4'
    ]);
    expect(unfitted).toEqual(['crop-5', 'crop-6']);
  });

  it('keeps the later smaller crops pending behind one that does not fit', () => {
    const { positions, unfitted } = distributeUnplacedStroke(
      buildStrokeContext([5, 20, 2]),
      BRUSH_PATTERNS.singleRow,
      { start: { x: 10, y: 50 }, current: { x: 30, y: 50 } }
    );

    expect([...positions.keys()]).toEqual(['crop-1']);
    expect(unfitted).toEqual(['crop-2', 'crop-3']);
  });

  it('gives a tap one position instead of an endless row', () => {
    const { positions, unfitted } = distributeUnplacedStroke(
      buildStrokeContext([5, 5, 5]),
      BRUSH_PATTERNS.singleRow,
      TAP
    );

    expect([...positions]).toEqual([['crop-1', { x: 50, y: 50 }]]);
    expect(unfitted).toEqual(['crop-2', 'crop-3']);
  });
});

describe('distributeUnplacedStroke one by one', () => {
  it('places only the first crop, at the end of the stroke', () => {
    const { positions, unfitted, omitted } = distributeUnplacedStroke(
      buildStrokeContext([5, 5, 5]),
      BRUSH_PATTERNS.individual,
      LONG_STROKE
    );

    expect([...positions]).toEqual([['crop-1', LONG_STROKE.current]]);
    expect(unfitted).toEqual(['crop-2', 'crop-3']);
    expect(omitted).toEqual([]);
  });

  it('places none on a conflict, even if the second crop would fit', () => {
    const { positions, unfitted, omitted } = distributeUnplacedStroke(
      buildStrokeContext([10, 2], { destinationCrops: [existingAt(180)] }),
      BRUSH_PATTERNS.individual,
      LONG_STROKE
    );

    expect(positions.size).toBe(0);
    expect(unfitted).toEqual(['crop-1', 'crop-2']);
    expect(omitted).toEqual([
      {
        position: LONG_STROKE.current,
        vitalRadius: 10,
        conflict: TRANSPLANT_CONFLICTS.collision
      }
    ]);
  });
});

describe('distributeUnplacedStroke in any pattern', () => {
  it.each(ROW_PATTERNS)(
    'keeps every crop of a %s farther than the sum of radii from a placed one',
    (pattern) => {
      const existing = existingAt(60, 10);
      const { positions } = distributeUnplacedStroke(
        buildStrokeContext([5, 5, 5, 5, 5, 5], {
          destinationCrops: [existing]
        }),
        pattern,
        LONG_STROKE
      );

      const distances = [...positions.values()].map(({ x, y }) =>
        Math.hypot(x - existing.position.x, y - existing.position.y)
      );
      expect(distances).toHaveLength(6);
      expect(Math.min(...distances)).toBeGreaterThan(15);
    }
  );

  it.each(ROW_PATTERNS)(
    'keeps every free position of a %s inside a round bed',
    (pattern) => {
      const bed = {
        ...STROKE_BED,
        width: 100,
        height: 100,
        shape: buildCircleShape()
      };
      const { positions } = distributeUnplacedStroke(
        buildStrokeContext(Array<number>(20).fill(5), { bed }),
        pattern,
        { start: { x: 50, y: 2 }, current: { x: 98, y: 50 } }
      );

      const fromCentre = [...positions.values()].map(({ x, y }) =>
        Math.hypot(x - 50, y - 50)
      );
      expect(fromCentre.length).toBeGreaterThan(0);
      expect(Math.max(...fromCentre)).toBeLessThanOrEqual(50);
    }
  );
});

describe('distributeUnplacedStroke with crops placed before', () => {
  it.each(Object.values(BRUSH_PATTERNS))(
    'omits the place taken by one of them in %s',
    (pattern) => {
      const free = distributeUnplacedStroke(
        buildStrokeContext([5, 5]),
        pattern,
        LONG_STROKE
      );
      const [position] = free.positions.values();

      const taken = distributeUnplacedStroke(
        buildStrokeContext([5, 5], {
          placed: [
            buildCropPlacementItem({
              id: 'placed',
              bedId: 'source',
              position,
              vitalRadius: 1
            })
          ]
        }),
        pattern,
        LONG_STROKE
      );

      expect(taken.omitted).toContainEqual({
        position,
        vitalRadius: 5,
        conflict: TRANSPLANT_CONFLICTS.collision
      });
      expect([...taken.positions.values()]).not.toContainEqual(position);
    }
  );

  it('places nothing with a tap on any mark of the seeds of one hole in a seedbed', () => {
    const seeds = [20, TAP.current.x + 1].map((x, index) =>
      buildCropPlacementItem({
        id: `seed-${index}`,
        bedId: 'source',
        holeId: 'hole-1',
        position: { x, y: TAP.current.y }
      })
    );
    const { positions, unfitted } = distributeUnplacedStroke(
      buildStrokeContext([5, 5], { bed: STROKE_SEEDBED, placed: seeds }),
      BRUSH_PATTERNS.singleRow,
      TAP
    );

    expect(positions.size).toBe(0);
    expect(unfitted).toEqual(['crop-1', 'crop-2']);
  });

  it.each(
    Object.values(BRUSH_PATTERNS).flatMap((pattern) =>
      [STROKE_BED, STROKE_SEEDBED].map((bed) => ({
        pattern,
        bed,
        bedType: bed.bedType
      }))
    )
  )(
    'gives no position in $pattern on a $bedType when no crop is pending',
    ({ pattern, bed }) => {
      const result = distributeUnplacedStroke(
        buildStrokeContext([], { bed, destinationCrops: [existingAt(190)] }),
        pattern,
        LONG_STROKE
      );

      expect(result).toEqual({
        positions: new Map(),
        unfitted: [],
        omitted: []
      });
    }
  );
});

describe('distributeUnplacedStroke in a seedbed', () => {
  it.each([
    ['the end of a stroke', LONG_STROKE, 190],
    ['a tap', TAP, 50]
  ])(
    'ignores the pattern and places the rings around %s',
    (_name, stroke, x) => {
      const context = buildStrokeContext([5, 5, 5], {
        bed: STROKE_SEEDBED
      });
      const results = Object.values(BRUSH_PATTERNS).map((pattern) =>
        distributeUnplacedStroke(context, pattern, stroke)
      );

      results.forEach(({ positions, unfitted, omitted }) => {
        const [first, second, third] = positions.values();
        expect(positions.size).toBe(3);
        expect(first).toEqual({ x, y: 50 });
        expect(second.x).toBeCloseTo(x - 0.1);
        expect(second.y).toBeCloseTo(50.1732, 4);
        expect(third.x).toBeCloseTo(x + 0.1);
        expect(third.y).toBeCloseTo(50.1732, 4);
        expect(unfitted).toEqual([]);
        expect(omitted).toEqual([]);
      });
    }
  );

  it('places 37 of 38 crops in an empty seedbed', () => {
    const { positions, unfitted } = distributeUnplacedStroke(
      buildStrokeContext(Array<number>(38).fill(1), {
        bed: STROKE_SEEDBED
      }),
      BRUSH_PATTERNS.singleRow,
      TAP
    );

    expect(positions.size).toBe(37);
    expect(unfitted).toEqual(['crop-38']);
  });

  it('places nothing on the mark of a crop', () => {
    const context = buildStrokeContext([5, 5], {
      bed: STROKE_SEEDBED,
      destinationCrops: [
        buildCropPlacementItem({
          bedId: STROKE_SEEDBED.id,
          position: { x: TAP.current.x + 1, y: TAP.current.y }
        })
      ]
    });

    const result = distributeUnplacedStroke(
      context,
      BRUSH_PATTERNS.individual,
      TAP
    );

    expect(result.positions.size).toBe(0);
    expect(result.unfitted).toEqual(['crop-1', 'crop-2']);
    expect(result.omitted).toEqual([
      {
        position: TAP.current,
        vitalRadius: 5,
        conflict: TRANSPLANT_CONFLICTS.collision
      }
    ]);
  });
});
