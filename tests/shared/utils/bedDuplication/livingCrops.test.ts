import { describe, expect, it } from 'vitest';

import { hasLivingCrops } from '../../../../src/shared/utils/bedDuplication/livingCrops';
import { buildLayoutCrop } from '../../../fixtures/locations/buildLocationLayout';

describe('hasLivingCrops', () => {
  it.each(['seeded', 'planted', 'growing'] as const)(
    'is true with a %s crop',
    (growthStatus) => {
      expect(hasLivingCrops([buildLayoutCrop({ growthStatus })])).toBe(true);
    }
  );

  it('is false with only harvested or dead crops', () => {
    expect(
      hasLivingCrops([
        buildLayoutCrop({ growthStatus: 'harvested' }),
        buildLayoutCrop({ growthStatus: 'dead' })
      ])
    ).toBe(false);
  });

  it('is false without crops', () => {
    expect(hasLivingCrops([])).toBe(false);
  });
});
