import { describe, expect, it } from 'vitest';

import { cropEnteredAt } from '../../../src/shared/utils/cropEnteredAt';
import { buildPlantInstance } from '../../fixtures/plantInstances/buildPlantInstance';

describe('cropEnteredAt', () => {
  it('returns the latest transplant day when the crop was transplanted', () => {
    const instance = buildPlantInstance({
      sownAt: '2026-03-01',
      boughtSeedling: { plantedAt: '2026-03-20' },
      transplantedAt: '2026-04-10'
    });

    expect(cropEnteredAt(instance)).toBe('2026-04-10');
  });

  it('returns the planting day of a bought seedling that was never transplanted', () => {
    const instance = buildPlantInstance({
      sownAt: '2026-03-01',
      boughtSeedling: { plantedAt: '2026-03-20', sownAtEstimated: true }
    });

    expect(cropEnteredAt(instance)).toBe('2026-03-20');
  });

  it('returns the day of the handover when the crop came from another owner', () => {
    const instance = buildPlantInstance({
      sownAt: '2026-03-01',
      boughtSeedling: { plantedAt: '2026-03-20' },
      arrival: { arrivedAt: '2026-05-12' }
    });

    expect(cropEnteredAt(instance)).toBe('2026-05-12');
  });

  it('returns the transplant day of a crop that was handed over before', () => {
    const instance = buildPlantInstance({
      sownAt: '2026-03-01',
      arrival: { arrivedAt: '2026-05-12' },
      transplantedAt: '2026-06-02'
    });

    expect(cropEnteredAt(instance)).toBe('2026-06-02');
  });

  it('returns the sowing day otherwise', () => {
    const instance = buildPlantInstance({ sownAt: '2026-03-01' });

    expect(cropEnteredAt(instance)).toBe('2026-03-01');
  });
});
