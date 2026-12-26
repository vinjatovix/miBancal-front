import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { computeDuplicatePlacements } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/layoutDuplicatePlacements';
import type { PlantingBed } from '../../../../../src/types/PlantInstance/plantPlacementTypes';
import { buildCropPlacementItem } from '../../../../fixtures/plantInstances/buildPlantInstance';

const BED: PlantingBed = {
  id: 'bed-1',
  width: 200,
  height: 100,
  shape: { kind: 'rectangle' }
};

const SEED_LOT_ID = '0b7f1c2e-5d4a-4c1b-9f3e-2a6d8e1f4b70';

describe('computeDuplicatePlacements', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 25, 9, 30));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('sows the copy today and keeps the seed lot of the original', () => {
    const crop = buildCropPlacementItem({
      bedId: BED.id,
      vitalRadius: 10,
      sownAt: '2026-12-04',
      seedLotId: SEED_LOT_ID
    });

    const placements = computeDuplicatePlacements([crop], BED, [crop]);

    expect(placements).toHaveLength(1);
    expect(placements[0]).toMatchObject({
      sownAt: '2026-12-25',
      seedLotId: SEED_LOT_ID
    });
  });

  it('copies the variety but not the notes', () => {
    const crop = buildCropPlacementItem({
      bedId: BED.id,
      vitalRadius: 10,
      variety: 'Raf',
      notes: 'Junto al muro'
    });

    const [placement] = computeDuplicatePlacements([crop], BED, [crop]);

    expect(placement.variety).toBe('Raf');
    expect(placement).not.toHaveProperty('notes');
  });
});
