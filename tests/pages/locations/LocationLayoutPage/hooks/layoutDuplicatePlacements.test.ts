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

  it('confirms the copy of a crop sown in the garden as sown today', () => {
    const crop = buildCropPlacementItem({
      bedId: BED.id,
      vitalRadius: 10,
      sownAt: '2026-12-04',
      sownHere: true
    });

    const [placement] = computeDuplicatePlacements([crop], BED, [crop]);

    expect(placement).toMatchObject({ sownAt: '2026-12-25', sownHere: true });
  });

  it('keeps the day of a planned crop and never confirms its sowing', () => {
    const crop = buildCropPlacementItem({
      bedId: BED.id,
      vitalRadius: 10,
      sownAt: '2026-12-04',
      enteredAt: '2027-03-03',
      sownHere: true
    });

    const [placement] = computeDuplicatePlacements([crop], BED, [crop]);

    expect(placement.sownAt).toBe('2027-03-03');
    expect(placement).not.toHaveProperty('sownHere');
  });

  it('keeps the planting day of an unsaved seedling planned for later', () => {
    const crop = buildCropPlacementItem({
      bedId: BED.id,
      vitalRadius: 10,
      sownAt: '2026-12-04',
      enteredAt: undefined,
      boughtSeedling: { plantedAt: '2027-03-03' }
    });

    const [placement] = computeDuplicatePlacements([crop], BED, [crop]);

    expect(placement.sownAt).toBe('2027-03-03');
  });

  it.each([
    ['a bought seedling', { boughtSeedling: { plantedAt: '2026-12-01' } }],
    ['another origin', { sownHere: false }]
  ])('copies a crop from %s without an origin', (_label, origin) => {
    const crop = buildCropPlacementItem({
      bedId: BED.id,
      vitalRadius: 10,
      ...origin
    });

    const [placement] = computeDuplicatePlacements([crop], BED, [crop]);

    expect(placement).not.toHaveProperty('sownHere');
    expect(placement).not.toHaveProperty('boughtSeedling');
  });
});
