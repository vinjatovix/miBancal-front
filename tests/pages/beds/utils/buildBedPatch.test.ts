import { describe, expect, it } from 'vitest';

import { buildBedPatch } from '../../../../src/pages/beds/utils/buildBedPatch';
import type { BedFormData } from '../../../../src/pages/beds/utils/validateBedForm';
import { buildBed } from '../../../fixtures/beds/buildBed';

const bed = buildBed({
  name: 'Bancal',
  width: 120,
  height: 240,
  depth: 30,
  locationId: null,
  location: null
});

function values(overrides: Partial<BedFormData> = {}): BedFormData {
  return {
    name: 'Bancal',
    width: '120',
    height: '240',
    depth: '30',
    locationId: '',
    ...overrides
  };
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
});
