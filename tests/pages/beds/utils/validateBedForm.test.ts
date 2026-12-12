import { describe, expect, it } from 'vitest';

import { validateBedForm } from '../../../../src/pages/beds/utils/validateBedForm';
import { buildBedFormData } from '../../../fixtures/beds/buildBedFormData';

const validFormData = buildBedFormData();

describe('validateBedForm', () => {
  it('returns valid true and no errors for complete valid form data', () => {
    const result = validateBedForm(validFormData);

    expect(result.isValid).toBe(true);
    expect(result.errors).toEqual({});
  });

  it.each([
    { name: '', expectedError: 'bed.form.errors.name_required' },
    { name: '   ', expectedError: 'bed.form.errors.name_required' },
    { name: 'a'.repeat(201), expectedError: 'bed.form.errors.name_too_long' }
  ])('validates bed name constraints: "$name"', ({ name, expectedError }) => {
    const result = validateBedForm({ ...validFormData, name });

    expect(result.isValid).toBe(false);
    expect(result.errors.name).toBe(expectedError);
  });

  it.each([
    {
      field: 'width' as const,
      value: '',
      expected: 'bed.form.errors.dimension_required'
    },
    {
      field: 'width' as const,
      value: 'abc',
      expected: 'bed.form.errors.dimension_invalid'
    },
    {
      field: 'width' as const,
      value: '0',
      expected: 'bed.form.errors.dimension_min'
    },
    {
      field: 'width' as const,
      value: '-5',
      expected: 'bed.form.errors.dimension_min'
    },
    {
      field: 'height' as const,
      value: '',
      expected: 'bed.form.errors.dimension_required'
    },
    {
      field: 'height' as const,
      value: '0',
      expected: 'bed.form.errors.dimension_min'
    },
    {
      field: 'depth' as const,
      value: '',
      expected: 'bed.form.errors.dimension_required'
    },
    {
      field: 'depth' as const,
      value: '-1',
      expected: 'bed.form.errors.dimension_min'
    }
  ])(
    'validates dimension $field with value "$value"',
    ({ field, value, expected }) => {
      const result = validateBedForm({ ...validFormData, [field]: value });

      expect(result.isValid).toBe(false);
      expect(result.errors[field]).toBe(expected);
    }
  );

  it.each([
    { locationId: '', expectedError: 'bed.form.errors.location_required' },
    { locationId: '   ', expectedError: 'bed.form.errors.location_required' }
  ])('validates locationId requirement', ({ locationId, expectedError }) => {
    const result = validateBedForm({ ...validFormData, locationId });

    expect(result.isValid).toBe(false);
    expect(result.errors.locationId).toBe(expectedError);
  });

  it.each([
    { bedType: '', environment: '' },
    { bedType: 'seedbed', environment: 'greenhouse' }
  ] as const)(
    'accepts bedType "$bedType" and environment "$environment"',
    ({ bedType, environment }) => {
      const result = validateBedForm({
        ...validFormData,
        bedType,
        environment
      });

      expect(result.isValid).toBe(true);
      expect(result.errors).toEqual({});
    }
  );

  it.each([
    { diameter: '', expected: 'bed.form.errors.dimension_required' },
    { diameter: '0', expected: 'bed.form.errors.dimension_min' },
    { diameter: '-5', expected: 'bed.form.errors.dimension_min' },
    { diameter: 'abc', expected: 'bed.form.errors.dimension_invalid' }
  ])(
    'validates the diameter "$diameter" of a round bed',
    ({ diameter, expected }) => {
      const result = validateBedForm({
        ...validFormData,
        shapeKind: 'circle',
        diameter,
        width: '',
        height: ''
      });

      expect(result.errors).toEqual({ diameter: expected });
    }
  );

  it('ignores width and height of a round bed with a valid diameter', () => {
    const result = validateBedForm({
      ...validFormData,
      shapeKind: 'circle',
      diameter: '60',
      width: '',
      height: '0'
    });

    expect(result.isValid).toBe(true);
  });

  it('ignores the diameter of a rectangular bed', () => {
    const result = validateBedForm({ ...validFormData, diameter: 'abc' });

    expect(result.isValid).toBe(true);
  });

  it('validates the depth of a round bed', () => {
    const result = validateBedForm({
      ...validFormData,
      shapeKind: 'circle',
      diameter: '60',
      depth: ''
    });

    expect(result.errors).toEqual({
      depth: 'bed.form.errors.dimension_required'
    });
  });

  it('validates width and height of a bed with an unknown shape', () => {
    const result = validateBedForm({
      ...validFormData,
      shapeKind: 'unknown',
      width: ''
    });

    expect(result.errors).toEqual({
      width: 'bed.form.errors.dimension_required'
    });
  });
});
