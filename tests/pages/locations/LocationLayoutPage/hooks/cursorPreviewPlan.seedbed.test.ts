import { describe, expect, it } from 'vitest';

import {
  planCursorPreview,
  type CursorPreviewInput
} from '../../../../../src/pages/locations/LocationLayoutPage/hooks/cursorPreviewPlan';
import { generateHexagonalHoleCandidates } from '../../../../../src/shared/utils/sowingHole/holeLayout';
import {
  BED_A,
  SEEDBED,
  brushOn,
  cropAt,
  cropsOf,
  hoverAt,
  input,
  states
} from '../../../../fixtures/cursorPreviewPlanFixtures';

describe('planCursorPreview in a seedbed', () => {
  it('returns null while the seeds per hole are unknown', () => {
    expect(
      planCursorPreview(input({ seedCount: null, ...hoverAt(25, 225) }))
    ).toBeNull();
  });

  it('places a free hole at the local point', () => {
    const preview = planCursorPreview(input(hoverAt(25, 225)));

    expect(preview?.bedId).toBe(SEEDBED.id);
    expect(states(preview)).toEqual([
      { local: { x: 25, y: 25 }, hasCollision: false, isOutOfBounds: false }
    ]);
  });

  it('reports a hole whose mark crosses the edge', () => {
    const preview = planCursorPreview(input(hoverAt(0.5, 225)));

    expect(preview?.items[0]?.isOutOfBounds).toBe(true);
  });

  it('reports a hole without free candidates', () => {
    const crops = generateHexagonalHoleCandidates({ x: 25, y: 25 }).map(
      (position, index) =>
        cropAt(SEEDBED.id, position, { id: `seed-${index}`, holeId: 'hole-1' })
    );

    const preview = planCursorPreview(
      input({ cropsByBed: cropsOf(SEEDBED.id, crops), ...hoverAt(25, 225) })
    );

    expect(preview?.items[0]?.hasCollision).toBe(true);
  });

  it.each([
    [1, false],
    [2, true]
  ])(
    'evaluates a hole of %s seeds with a single free candidate as colliding: %s',
    (seedCount, hasCollision) => {
      const crops = generateHexagonalHoleCandidates({ x: 25, y: 25 })
        .slice(1)
        .map((position, index) =>
          cropAt(SEEDBED.id, position, {
            id: `seed-${index}`,
            holeId: 'hole-1'
          })
        );

      const preview = planCursorPreview(
        input({
          seedCount,
          cropsByBed: cropsOf(SEEDBED.id, crops),
          ...hoverAt(25, 225)
        })
      );

      expect(preview?.items).toHaveLength(1);
      expect(preview?.items[0]?.hasCollision).toBe(hasCollision);
    }
  );

  it('marks a hole over a crop as colliding', () => {
    const preview = planCursorPreview(input(hoverAt(25, 225, true)));

    expect(preview?.items[0]?.hasCollision).toBe(true);
  });

  it.each([
    [
      'the double row brush',
      brushOn(SEEDBED.id, { brushPattern: 'double-row', ...hoverAt(25, 225) })
    ],
    ['a single plant', input(hoverAt(25, 225))]
  ])('shows a single hole for %s', (_label, value) => {
    expect(planCursorPreview(value)?.items).toHaveLength(1);
  });
});

describe('planCursorPreview brush patterns', () => {
  function patternAt50(
    brushPattern: CursorPreviewInput['brushPattern'],
    cropsByBed: CursorPreviewInput['cropsByBed'] = new Map()
  ) {
    return planCursorPreview(brushOn(BED_A.id, { brushPattern, cropsByBed }));
  }

  it('shows one single row entry under the pointer', () => {
    expect(patternAt50('single-row')?.items.map((item) => item.local)).toEqual([
      { x: 50, y: 50 }
    ]);
  });

  it('shows the two double row entries', () => {
    expect(patternAt50('double-row')?.items.map((item) => item.local)).toEqual([
      { x: 50, y: 70.5 },
      { x: 50, y: 29.5 }
    ]);
  });

  it('shows the staggered entry half a row height down', () => {
    const items = patternAt50('staggered-triangle')?.items ?? [];

    expect(items).toHaveLength(1);
    expect(items[0]?.local.x).toBeCloseTo(50);
    expect(items[0]?.local.y).toBeCloseTo(50 + (41 * Math.sqrt(3)) / 4);
  });

  it('reports each double row entry on its own', () => {
    const cropsByBed = cropsOf(BED_A.id, [
      cropAt(BED_A.id, { x: 50, y: 29.5 })
    ]);

    expect(
      patternAt50('double-row', cropsByBed)?.items.map(
        (item) => item.hasCollision
      )
    ).toEqual([false, true]);
  });
});
