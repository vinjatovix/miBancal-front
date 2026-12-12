import { describe, expect, it } from 'vitest';

import { buildBedPatch } from '../../../../src/pages/beds/utils/buildBedPatch';
import type { BedFormData } from '../../../../src/pages/beds/utils/validateBedForm';
import { buildBed } from '../../../fixtures/beds/buildBed';
import { buildBedFormData } from '../../../fixtures/beds/buildBedFormData';
import {
  buildCircleShape,
  buildUnknownShape
} from '../../../fixtures/beds/buildBedShape';

const bed = buildBed({
  name: 'Bancal',
  width: 120,
  height: 240,
  depth: 30,
  locationId: null,
  location: null
});

function values(overrides: Partial<BedFormData> = {}): BedFormData {
  return buildBedFormData({ name: 'Bancal', locationId: '', ...overrides });
}

describe('buildBedPatch', () => {
  it('returns an empty patch when nothing changes', () => {
    expect(buildBedPatch(bed, values())).toEqual({});
  });

  it('includes the location when a bed without location gets one', () => {
    expect(buildBedPatch(bed, values({ locationId: ' loc-1 ' }))).toEqual({
      locationId: 'loc-1'
    });
  });

  it('includes the location when the bed moves to another one', () => {
    const placed = buildBed({ ...bed, locationId: 'loc-1' });

    expect(buildBedPatch(placed, values({ locationId: 'loc-2' }))).toEqual({
      locationId: 'loc-2'
    });
  });

  it('omits the location when it stays the same', () => {
    const placed = buildBed({ ...bed, locationId: 'loc-1' });

    expect(buildBedPatch(placed, values({ locationId: 'loc-1' }))).toEqual({});
  });

  it('includes a changed bed type', () => {
    const typed = buildBed({ ...bed, bedType: 'in_ground' });

    expect(buildBedPatch(typed, values({ bedType: 'seedbed' }))).toEqual({
      bedType: 'seedbed'
    });
  });

  it('sends null when the bed type is cleared', () => {
    const typed = buildBed({ ...bed, bedType: 'container' });

    expect(buildBedPatch(typed, values({ bedType: '' }))).toEqual({
      bedType: null
    });
  });

  it('omits classification fields that do not change', () => {
    const classified = buildBed({
      ...bed,
      bedType: 'raised_bed',
      environment: 'indoor'
    });

    expect(
      buildBedPatch(
        classified,
        values({ bedType: 'raised_bed', environment: 'indoor' })
      )
    ).toEqual({});
  });

  it('sends null when the environment goes from outdoor to not stated', () => {
    const outdoor = buildBed({ ...bed, environment: 'outdoor' });

    expect(buildBedPatch(outdoor, values({ environment: '' }))).toEqual({
      environment: null
    });
  });

  it('adds only the bed type when a bed without type gets one', () => {
    const untyped = buildBed({ ...bed, bedType: null, environment: null });

    expect(buildBedPatch(untyped, values({ bedType: 'raised_bed' }))).toEqual({
      bedType: 'raised_bed'
    });
  });

  it('omits the shape when it does not change', () => {
    expect(buildBedPatch(bed, values({ shapeKind: 'rectangle' }))).toEqual({});
  });

  it('omits an unknown stored shape that is left untouched', () => {
    const unknown = buildBed({ ...bed, shape: buildUnknownShape() });

    expect(buildBedPatch(unknown, values({ shapeKind: 'unknown' }))).toEqual(
      {}
    );
  });

  it('sends the round shape and the diameter as both sides', () => {
    const patch = buildBedPatch(
      bed,
      values({ shapeKind: 'circle', diameter: '60' })
    );

    expect(patch).toEqual({ shape: { kind: 'circle' }, width: 60, height: 60 });
  });

  it('replaces an unknown shape with a rectangle when chosen', () => {
    const unknown = buildBed({ ...bed, shape: buildUnknownShape() });

    expect(buildBedPatch(unknown, values({ shapeKind: 'rectangle' }))).toEqual({
      shape: { kind: 'rectangle' }
    });
  });

  it('never sends extra shape properties', () => {
    const round = buildBed({ ...bed, shape: buildCircleShape() });

    const patch = buildBedPatch(round, values({ shapeKind: 'rectangle' }));

    expect(Object.keys(patch.shape ?? {})).toEqual(['kind']);
  });

  describe('placed beds', () => {
    const placed = buildBed({
      ...bed,
      locationId: 'loc-1',
      position: { x: 300, y: 200 },
      rotation: 30
    });
    const placedValues = (overrides: Partial<BedFormData> = {}) =>
      values({ locationId: 'loc-1', ...overrides });

    it('recentres a bed that becomes round and resets its rotation', () => {
      const patch = buildBedPatch(
        placed,
        placedValues({ shapeKind: 'circle', diameter: '60' })
      );
      const radians = Math.PI / 6;
      const centre = {
        x: 300 + 60 * Math.cos(radians) - 120 * Math.sin(radians),
        y: 200 + 60 * Math.sin(radians) + 120 * Math.cos(radians)
      };

      expect(patch.shape).toEqual({ kind: 'circle' });
      expect(patch.width).toBe(60);
      expect(patch.height).toBe(60);
      expect(patch.rotation).toBe(0);
      expect(patch.position?.x).toBeCloseTo(centre.x - 30, 9);
      expect(patch.position?.y).toBeCloseTo(centre.y - 30, 9);
    });

    it('recentres a width change without sending the rotation', () => {
      const straight = buildBed({ ...placed, rotation: 0 });

      expect(buildBedPatch(straight, placedValues({ width: '160' }))).toEqual({
        width: 160,
        position: { x: 280, y: 200 }
      });
    });

    it('does not send placement when only the name changes', () => {
      expect(buildBedPatch(placed, placedValues({ name: 'Otro' }))).toEqual({
        name: 'Otro'
      });
    });

    it('does not send placement for an unplaced bed', () => {
      const unplaced = buildBed({ ...placed, position: null });

      expect(
        buildBedPatch(
          unplaced,
          placedValues({ shapeKind: 'circle', diameter: '60' })
        )
      ).toEqual({ shape: { kind: 'circle' }, width: 60, height: 60 });
    });
  });
});
