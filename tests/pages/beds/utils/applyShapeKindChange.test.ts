import { describe, expect, it } from 'vitest';

import {
  applyShapeKindChange,
  withoutShapeErrors
} from '../../../../src/pages/beds/utils/applyShapeKindChange';
import { buildBedFormData } from '../../../fixtures/beds/buildBedFormData';

describe('applyShapeKindChange', () => {
  it('proposes the shorter side as diameter when switching to round', () => {
    const form = buildBedFormData({ width: '80', height: '120' });

    const next = applyShapeKindChange(form, 'circle');

    expect(next.shapeKind).toBe('circle');
    expect(next.diameter).toBe('80');
  });

  it('copies the diameter to width and height when switching to rectangle', () => {
    const form = buildBedFormData({
      shapeKind: 'circle',
      diameter: '60',
      width: '80',
      height: '120'
    });

    const next = applyShapeKindChange(form, 'rectangle');

    expect(next.shapeKind).toBe('rectangle');
    expect(next.width).toBe('60');
    expect(next.height).toBe('60');
  });

  it.each(['circle', 'rectangle'] as const)(
    'treats an unknown shape as a rectangle when switching to %s',
    (kind) => {
      const fromUnknown = buildBedFormData({
        shapeKind: 'unknown',
        width: '90',
        height: '150'
      });
      const fromRectangle = buildBedFormData({ width: '90', height: '150' });

      expect(applyShapeKindChange(fromUnknown, kind)).toEqual(
        applyShapeKindChange(fromRectangle, kind)
      );
    }
  );

  it('keeps the width and height when switching rectangle to rectangle', () => {
    const form = buildBedFormData({ width: '80', height: '120' });

    expect(applyShapeKindChange(form, 'rectangle')).toEqual(form);
  });

  it('proposes the only valid side as diameter while the other is empty', () => {
    const form = buildBedFormData({ width: '', height: '120' });

    expect(applyShapeKindChange(form, 'circle').diameter).toBe('120');
  });

  it('ignores a zero side when proposing the diameter', () => {
    const form = buildBedFormData({ width: '0', height: '120' });

    expect(applyShapeKindChange(form, 'circle').diameter).toBe('120');
  });

  it('keeps the typed diameter when no side is a valid number yet', () => {
    const form = buildBedFormData({ width: '', height: 'abc', diameter: '45' });

    expect(applyShapeKindChange(form, 'circle').diameter).toBe('45');
  });
});

describe('withoutShapeErrors', () => {
  it('drops shape and size errors and keeps the rest', () => {
    const errors = {
      name: 'bed.form.errors.name_required',
      shapeKind: 'bed.form.errors.shape_overlaps_bed',
      width: 'bed.form.errors.dimension_min',
      height: 'bed.form.errors.dimension_min',
      diameter: 'bed.form.errors.dimension_required',
      depth: 'bed.form.errors.dimension_required',
      locationId: 'bed.form.errors.location_required'
    };

    expect(withoutShapeErrors(errors)).toEqual({
      name: 'bed.form.errors.name_required',
      depth: 'bed.form.errors.dimension_required',
      locationId: 'bed.form.errors.location_required'
    });
  });
});
