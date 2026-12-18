import { describe, expect, it } from 'vitest';

import { validateGreenhouseForm } from '../../../../../src/components/beds/layout/GreenhouseForm/greenhouseFormValidation';

const VALID = { name: '  Invernadero norte  ', width: '600', height: '300' };

describe('validateGreenhouseForm', () => {
  it.each(['', '   '])('asks for a name when it is %j', (name) => {
    expect(validateGreenhouseForm({ ...VALID, name })).toEqual({
      ok: false,
      errors: { name: 'bed.layout.greenhouse.form.name_required' }
    });
  });

  it('rejects a name of 101 characters and accepts one of 100', () => {
    expect(validateGreenhouseForm({ ...VALID, name: 'a'.repeat(101) })).toEqual(
      {
        ok: false,
        errors: { name: 'bed.layout.greenhouse.form.name_too_long' }
      }
    );
    expect(validateGreenhouseForm({ ...VALID, name: 'a'.repeat(100) }).ok).toBe(
      true
    );
  });

  it.each(['0', '-1', 'abc', ''])('rejects a width of %j', (width) => {
    expect(validateGreenhouseForm({ ...VALID, width })).toEqual({
      ok: false,
      errors: { width: 'bed.layout.greenhouse.form.width_invalid' }
    });
  });

  it.each(['0', '-1', 'abc', ''])('rejects a length of %j', (height) => {
    expect(validateGreenhouseForm({ ...VALID, height })).toEqual({
      ok: false,
      errors: { height: 'bed.layout.greenhouse.form.height_invalid' }
    });
  });

  it('normalises valid data', () => {
    expect(validateGreenhouseForm(VALID)).toEqual({
      ok: true,
      values: { name: 'Invernadero norte', width: 600, height: 300 }
    });
  });
});
