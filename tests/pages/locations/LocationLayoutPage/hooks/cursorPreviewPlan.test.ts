import { describe, expect, it } from 'vitest';

import {
  BRUSH_PATTERNS,
  PLANTING_TOOLS
} from '../../../../../src/types/PlantInstance/brushSelectionTypes';
import { calculateVitalRadius } from '../../../../../src/components/beds/visualizer/utils/spatialCollisions';
import { planCursorPreview } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/cursorPreviewPlan';
import { evaluateStroke } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/layoutBrushStroke';
import { evaluateStoredPlacement } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/layoutPlantingOperations';
import {
  BED_A,
  BED_B,
  PLANT,
  PLANT_RADIUS,
  brushOn,
  cropAt,
  cropsOf,
  hoverAt,
  input,
  plantWithSpacing,
  states
} from '../../../../fixtures/cursorPreviewPlanFixtures';

describe('planCursorPreview visibility', () => {
  it.each([
    ['the select tool', { toolMode: PLANTING_TOOLS.select }],
    ['no active plant', { activePlant: null }],
    ['no hover', { hover: null }],
    ['a suspended preview', { isSuspended: true }],
    [
      'a point outside every bed',
      { ...hoverAt(150, 50), activeBedId: BED_A.id }
    ],
    ['the brush without a selected bed', { activeBedId: null }],
    ['the brush over another bed', { activeBedId: BED_B.id }]
  ])('returns null for %s', (_label, overrides) => {
    expect(planCursorPreview(input(overrides))).toBeNull();
  });

  it('places the individual brush at the local point of the selected bed', () => {
    const preview = planCursorPreview(brushOn(BED_B.id, hoverAt(230, 40)));

    expect(preview?.bedId).toBe(BED_B.id);
    expect(states(preview)).toEqual([
      { local: { x: 30, y: 40 }, hasCollision: false, isOutOfBounds: false }
    ]);
  });

  it.each([
    ['another selected bed', BED_A.id],
    ['no selected bed', null]
  ])(
    'shows no preview over a bed that is not active, with %s',
    (_label, activeBedId) => {
      const preview = planCursorPreview(
        input({ activeBedId, ...hoverAt(230, 40) })
      );

      expect(preview).toBeNull();
    }
  );

  it('describes a free entry of the active plant', () => {
    const preview = planCursorPreview(input());

    expect(preview?.items).toEqual([
      {
        id: 'cursor-preview-0',
        local: { x: 50, y: 50 },
        vitalRadius: calculateVitalRadius(40),
        commonName: PLANT.identity.name.primary,
        hasCollision: false,
        isOutOfBounds: false
      }
    ]);
  });

  it('uses the default vital radius without a positive plant spacing', () => {
    const preview = planCursorPreview(
      input({ activePlant: plantWithSpacing(0) })
    );

    expect(preview?.items[0]?.vitalRadius).toBe(calculateVitalRadius());
  });
});

describe('planCursorPreview placement state', () => {
  const overlapping = cropsOf(BED_A.id, [cropAt(BED_A.id, { x: 60, y: 50 })]);

  it('reports a collision with a saved crop', () => {
    const preview = planCursorPreview(input({ cropsByBed: overlapping }));

    expect(preview?.items[0]?.hasCollision).toBe(true);
  });

  it.each([
    ['a draft crop', { isNew: true }],
    ['a harvested crop', { growthStatus: 'harvested' as const }]
  ])('reports a collision with %s', (_label, overrides) => {
    const cropsByBed = cropsOf(BED_A.id, [
      cropAt(BED_A.id, { x: 60, y: 50 }, overrides)
    ]);

    expect(
      planCursorPreview(input({ cropsByBed }))?.items[0]?.hasCollision
    ).toBe(true);
  });

  it('reports the upper double row entry outside the bed', () => {
    const preview = planCursorPreview(
      brushOn(BED_A.id, {
        brushPattern: BRUSH_PATTERNS.doubleRow,
        ...hoverAt(50, 5)
      })
    );

    expect(states(preview)).toEqual([
      { local: { x: 50, y: 25.5 }, hasCollision: false, isOutOfBounds: false },
      { local: { x: 50, y: -15.5 }, hasCollision: false, isOutOfBounds: true }
    ]);
  });

  it('keeps a radius over the edge free', () => {
    expect(states(planCursorPreview(input(hoverAt(5, 50))))).toEqual([
      { local: { x: 5, y: 50 }, hasCollision: false, isOutOfBounds: false }
    ]);
  });

  it('matches the stored evaluation at tangent distance', () => {
    const crops = [cropAt(BED_A.id, { x: 90, y: 50 }, { vitalRadius: 20 })];
    const expected = evaluateStoredPlacement(
      BED_A,
      { x: 50, y: 50 },
      PLANT_RADIUS,
      crops
    );

    const item = planCursorPreview(
      input({ cropsByBed: cropsOf(BED_A.id, crops) })
    )?.items[0];

    expect(item?.hasCollision).toBe(true);
    expect(item?.hasCollision).toBe(expected.hasCollision);
    expect(item?.isOutOfBounds).toBe(expected.isOutOfBounds);
  });

  it('matches the stroke evaluation for the brush at tangent distance', () => {
    const cropsByBed = cropsOf(BED_A.id, [
      cropAt(BED_A.id, { x: 90, y: 50 }, { vitalRadius: 20 })
    ]);
    const [candidate] = evaluateStroke(
      BED_A,
      cropsByBed,
      [{ x: 50, y: 50 }],
      PLANT_RADIUS
    ).candidates;

    const item = planCursorPreview(brushOn(BED_A.id, { cropsByBed }))?.items[0];

    expect(item?.hasCollision).toBe(true);
    expect(item?.hasCollision).toBe(candidate?.omissionReason === 'collision');
    expect(item?.isOutOfBounds).toBe(false);
  });

  it('marks the individual brush over a crop as colliding', () => {
    const preview = planCursorPreview(input(hoverAt(50, 50, true)));

    expect(preview?.items[0]?.hasCollision).toBe(true);
  });

  it('marks every double row entry over a crop as colliding', () => {
    const preview = planCursorPreview(
      brushOn(BED_A.id, {
        brushPattern: BRUSH_PATTERNS.doubleRow,
        ...hoverAt(50, 50, true)
      })
    );

    expect(preview?.items.map((item) => item.hasCollision)).toEqual([
      true,
      true
    ]);
  });
});
