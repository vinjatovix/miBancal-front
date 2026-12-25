import { describe, expect, it } from 'vitest';

import { sharedValue } from '../../../../../src/components/beds/layout/CropDetailsCard/cropDetailsValues';

describe('sharedValue', () => {
  it('returns the value of a single crop', () => {
    expect(sharedValue(['2026-12-04'])).toEqual({
      isMixed: false,
      value: '2026-12-04'
    });
  });

  it('returns the value that every crop shares', () => {
    expect(sharedValue(['2026-12-04', '2026-12-04'])).toEqual({
      isMixed: false,
      value: '2026-12-04'
    });
  });

  it('reports several values when only the last crop differs', () => {
    expect(sharedValue(['2026-12-04', '2026-12-04', '2026-12-05'])).toEqual({
      isMixed: true
    });
  });

  it('has no value without crops', () => {
    expect(sharedValue([])).toBeNull();
  });
});
