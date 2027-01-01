import { afterEach, describe, expect, it, vi } from 'vitest';

import { computeHoleDuplicates } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/holeDuplicatePlacements';
import type { PlantingBed } from '../../../../../src/types/PlantInstance/plantPlacementTypes';
import { buildCropPlacementItem } from '../../../../fixtures/plantInstances/buildPlantInstance';

const SEEDBED: PlantingBed = {
  id: 'bed-seedbed',
  name: 'Semillero',
  width: 100,
  height: 100,
  shape: { kind: 'rectangle' },
  bedType: 'seedbed'
};

const HOLE_ID = '00000000-0000-4000-8000-000000000001';
const SEED_LOT_ID = '0b7f1c2e-5d4a-4c1b-9f3e-2a6d8e1f4b70';

describe('computeHoleDuplicates', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('sows every seed of the copy today, whatever the day of the original', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 25, 9, 30));
    const seeds = [50, 50.2].map((x, index) =>
      buildCropPlacementItem({
        id: `s${index}`,
        bedId: SEEDBED.id,
        holeId: HOLE_ID,
        sownAt: '2026-12-04',
        position: { x, y: 50 }
      })
    );

    const placements = computeHoleDuplicates(seeds, SEEDBED, seeds);

    expect(placements.map((placement) => placement.sownAt)).toEqual([
      '2026-12-25',
      '2026-12-25'
    ]);
  });

  it('keeps the day of a hole planned for later', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 25, 9, 30));
    const seeds = [50, 50.2].map((x, index) =>
      buildCropPlacementItem({
        id: `s${index}`,
        bedId: SEEDBED.id,
        holeId: HOLE_ID,
        enteredAt: '2027-01-20',
        position: { x, y: 50 }
      })
    );

    const placements = computeHoleDuplicates(seeds, SEEDBED, seeds);

    expect(placements.map((placement) => placement.sownAt)).toEqual([
      '2027-01-20',
      '2027-01-20'
    ]);
  });

  it('duplicates a hole with a fresh holeId, the remaining seed count, and the same seedLotId', () => {
    const seed1 = buildCropPlacementItem({
      id: 's1',
      bedId: SEEDBED.id,
      holeId: HOLE_ID,
      seedLotId: SEED_LOT_ID,
      position: { x: 50, y: 50 },
      vitalRadius: 5
    });
    const seed2 = buildCropPlacementItem({
      id: 's2',
      bedId: SEEDBED.id,
      holeId: HOLE_ID,
      seedLotId: SEED_LOT_ID,
      position: { x: 50.2, y: 50 },
      vitalRadius: 5
    });

    const existingCrops = [seed1, seed2];
    const targetCrops = [seed1, seed2];

    const placements = computeHoleDuplicates(
      targetCrops,
      SEEDBED,
      existingCrops
    );

    expect(placements).toHaveLength(2);
    const newHoleId = placements[0].holeId;
    expect(newHoleId).toBeDefined();
    expect(newHoleId).not.toBe(HOLE_ID);
    expect(placements[1].holeId).toBe(newHoleId);
    expect(placements[0].seedLotId).toBe(SEED_LOT_ID);
    expect(placements[1].seedLotId).toBe(SEED_LOT_ID);
    expect(placements[0].position).not.toEqual(seed1.position);
  });

  it('copies the lot and the variety of each seed but not the notes', () => {
    const texts = [
      { variety: 'Raf', seedLotId: SEED_LOT_ID, notes: 'Primera' },
      { variety: 'Rosa', seedLotId: 'lot-2', notes: 'Segunda' },
      {}
    ];
    const seeds = texts.map((seed, index) =>
      buildCropPlacementItem({
        id: `s${index}`,
        bedId: SEEDBED.id,
        holeId: HOLE_ID,
        position: { x: 50 + index * 0.2, y: 50 },
        ...seed
      })
    );

    const placements = computeHoleDuplicates(seeds, SEEDBED, seeds);

    expect(
      placements.map(({ variety, seedLotId }) => [variety, seedLotId])
    ).toEqual([
      ['Raf', SEED_LOT_ID],
      ['Rosa', 'lot-2'],
      [undefined, undefined]
    ]);
    expect(placements.some((placement) => 'notes' in placement)).toBe(false);
  });

  it('confirms every seed of the copy of a confirmed hole', () => {
    const seeds = [0, 1].map((index) =>
      buildCropPlacementItem({
        id: `s${index}`,
        bedId: SEEDBED.id,
        holeId: HOLE_ID,
        position: { x: 50 + index * 0.2, y: 50 },
        sownHere: true
      })
    );

    const placements = computeHoleDuplicates(seeds, SEEDBED, seeds);

    expect(placements.map(({ sownHere }) => sownHere)).toEqual([true, true]);
  });

  it('creates no placements when there is no room inside the bed', () => {
    const crowdedSeedbed: PlantingBed = {
      ...SEEDBED,
      width: 0.1,
      height: 0.1
    };
    const seed = buildCropPlacementItem({
      id: 's1',
      bedId: crowdedSeedbed.id,
      holeId: HOLE_ID,
      position: { x: 0.05, y: 0.05 },
      vitalRadius: 5
    });

    const placements = computeHoleDuplicates([seed], crowdedSeedbed, [seed]);

    expect(placements).toHaveLength(0);
  });

  it('omits seedLotId when the lot is in deletedLotIds', () => {
    const seed = buildCropPlacementItem({
      id: 's1',
      bedId: SEEDBED.id,
      holeId: HOLE_ID,
      seedLotId: SEED_LOT_ID,
      position: { x: 50, y: 50 },
      vitalRadius: 5
    });

    const deleted = new Set([SEED_LOT_ID]);
    const placements = computeHoleDuplicates([seed], SEEDBED, [seed], deleted);

    expect(placements).toHaveLength(1);
    expect(placements[0].seedLotId).toBeUndefined();
  });

  it('preserves seedLotId when the lot is not in deletedLotIds (e.g. on other error)', () => {
    const seed = buildCropPlacementItem({
      id: 's1',
      bedId: SEEDBED.id,
      holeId: HOLE_ID,
      seedLotId: SEED_LOT_ID,
      position: { x: 50, y: 50 },
      vitalRadius: 5
    });

    const deleted = new Set(['other-lot-id']);
    const placements = computeHoleDuplicates([seed], SEEDBED, [seed], deleted);

    expect(placements).toHaveLength(1);
    expect(placements[0].seedLotId).toBe(SEED_LOT_ID);
  });

  it('separates the copy by the 3 cm mark, not by the vital radius', () => {
    const seed = buildCropPlacementItem({
      id: 's1',
      bedId: SEEDBED.id,
      holeId: HOLE_ID,
      position: { x: 50, y: 50 },
      vitalRadius: 20
    });

    const [copy] = computeHoleDuplicates([seed], SEEDBED, [seed]);
    const gap = Math.hypot(copy.position.x - 50, copy.position.y - 50);

    expect(gap).toBeGreaterThanOrEqual(3);
    expect(gap).toBeLessThan(20);
  });

  it('skips the positions where the 3 cm mark would cross the bed edge', () => {
    const tinySeedbed: PlantingBed = { ...SEEDBED, width: 5, height: 4 };
    const seed = buildCropPlacementItem({
      id: 's1',
      bedId: tinySeedbed.id,
      holeId: HOLE_ID,
      position: { x: 2.5, y: 2 },
      vitalRadius: 1
    });

    const [copy] = computeHoleDuplicates([seed], tinySeedbed, [seed]);
    const { x, y } = copy.position;

    expect(x - 1.5).toBeGreaterThanOrEqual(0);
    expect(x + 1.5).toBeLessThanOrEqual(5);
    expect(y - 1.5).toBeGreaterThanOrEqual(0);
    expect(y + 1.5).toBeLessThanOrEqual(4);
  });

  it('falls back to a tight spot when no clear one is left in the bed', () => {
    const smallSeedbed: PlantingBed = { ...SEEDBED, width: 10, height: 10 };
    const seed = buildCropPlacementItem({
      id: 's1',
      bedId: smallSeedbed.id,
      holeId: HOLE_ID,
      position: { x: 5, y: 5 },
      vitalRadius: 12.5
    });

    const placements = computeHoleDuplicates([seed], smallSeedbed, [seed]);

    expect(placements).toHaveLength(1);
  });
});
