import { describe, expect, it } from 'vitest';

import {
  entersAfter,
  latestEntry
} from '../../../src/shared/utils/cropEntryDay';
import { omitKeys } from '../../fixtures/omitKeys';
import { buildCropPlacementItem } from '../../fixtures/plantInstances/buildPlantInstance';

const TODAY = '2026-12-21';

function crop(overrides: Parameters<typeof buildCropPlacementItem>[0] = {}) {
  return omitKeys(buildCropPlacementItem(overrides), ['position']);
}

describe('latestEntry', () => {
  it('returns null with no crops', () => {
    expect(latestEntry([])).toBeNull();
  });

  it('returns the latest entry day and skips crops without one', () => {
    const crops = [
      crop({ enteredAt: '2026-12-01' }),
      crop({ enteredAt: undefined }),
      crop({ enteredAt: '2026-12-10' })
    ];

    expect(latestEntry(crops)).toBe('2026-12-10');
  });
});

describe('entersAfter', () => {
  it.each([
    ['an unsaved crop', { isNew: true, enteredAt: '2026-12-25' }],
    ['a crop without entry day', { enteredAt: undefined }],
    ['a crop entering today', { enteredAt: TODAY }]
  ])('is false for %s', (_label, overrides) => {
    expect(entersAfter(crop(overrides), TODAY)).toBe(false);
  });

  it('is true for a crop entering after today', () => {
    expect(entersAfter(crop({ enteredAt: '2026-12-22' }), TODAY)).toBe(true);
  });
});
