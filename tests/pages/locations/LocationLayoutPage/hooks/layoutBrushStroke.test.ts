import { describe, expect, it } from 'vitest';

import { evaluateStroke } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/layoutBrushStroke';
import type { ResolvedBed } from '../../../../../src/components/beds/layout/utils/layoutTypes';
import type { CropPlacementItem } from '../../../../../src/types/PlantInstance/plantPlacementTypes';
import { buildCropPlacementItem } from '../../../../fixtures/plantInstances/buildPlantInstance';

const BED: ResolvedBed = {
  id: 'bed-a',
  name: 'Bancal A',
  width: 100,
  height: 100,
  shape: { kind: 'rectangle' },
  position: { x: 0, y: 0 },
  rotation: 0
};

const SEEDBED: ResolvedBed = { ...BED, bedType: 'seedbed' };

const RADIUS = 15;

function cropAt(
  x: number,
  overrides: Partial<CropPlacementItem> = {}
): CropPlacementItem {
  return buildCropPlacementItem({
    id: `crop-${x}`,
    bedId: BED.id,
    position: { x, y: 50 },
    vitalRadius: RADIUS,
    ...overrides
  });
}

function cropsOf(
  bedId: string,
  crops: readonly CropPlacementItem[]
): ReadonlyMap<string, readonly CropPlacementItem[]> {
  return new Map([[bedId, crops]]);
}

describe('evaluateStroke', () => {
  it('accepts a position in an empty bed', () => {
    const result = evaluateStroke(BED, new Map(), [{ x: 50, y: 50 }], RADIUS);

    expect(result.candidates).toHaveLength(1);
    expect(result.candidates[0]?.isValid).toBe(true);
    expect(result.accepted).toEqual([{ x: 50, y: 50 }]);
  });

  it.each([
    ['a planted crop', cropAt(60)],
    ['a harvested crop', cropAt(60, { growthStatus: 'harvested' })]
  ])('reports a collision with %s', (_label, crop) => {
    const result = evaluateStroke(
      BED,
      cropsOf(BED.id, [crop]),
      [{ x: 50, y: 50 }],
      RADIUS
    );

    expect(result.candidates[0]?.omissionReason).toBe('collision');
  });

  it('reports a position outside the bed', () => {
    const result = evaluateStroke(BED, new Map(), [{ x: 120, y: 50 }], RADIUS);

    expect(result.candidates[0]?.omissionReason).toBe('out_of_bounds');
  });

  it('accepts a seedbed position next to a crop', () => {
    const result = evaluateStroke(
      SEEDBED,
      cropsOf(SEEDBED.id, [cropAt(60)]),
      [{ x: 50, y: 50 }],
      RADIUS
    );

    expect(result.candidates[0]?.isValid).toBe(true);
  });

  it('reports a seedbed position on a crop', () => {
    const result = evaluateStroke(
      SEEDBED,
      cropsOf(SEEDBED.id, [cropAt(50)]),
      [{ x: 50, y: 50 }],
      RADIUS
    );

    expect(result.candidates[0]?.omissionReason).toBe('collision');
  });

  it.each([
    ['inside', 51, false],
    ['outside', 52, true]
  ])('tells a seedbed position %s the mark of a crop', (_label, x, isValid) => {
    const result = evaluateStroke(
      SEEDBED,
      cropsOf(SEEDBED.id, [cropAt(50)]),
      [{ x, y: 50 }],
      RADIUS
    );

    expect(result.candidates[0]?.isValid).toBe(isValid);
  });

  it('ignores the crops of another bed', () => {
    const result = evaluateStroke(
      BED,
      cropsOf('bed-b', [cropAt(60, { bedId: 'bed-b' })]),
      [{ x: 50, y: 50 }],
      RADIUS
    );

    expect(result.candidates[0]?.isValid).toBe(true);
  });
});
