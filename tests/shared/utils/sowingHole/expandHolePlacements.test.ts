import { describe, expect, it } from 'vitest';

import { expandHolePlacements } from '../../../../src/shared/utils/sowingHole/expandHolePlacements';
import { SEEDBED_TYPE } from '../../../../src/types/Bed/Bed';
import { buildLayoutCreateInput } from '../../../fixtures/plantInstances/buildPlantInstance';

const BASE_INPUT = buildLayoutCreateInput({
  bedId: '00000000-0000-4000-8000-000000000001',
  plantId: '5f0c3a8e-1b2d-4e6f-8a9b-0c1d2e3f4a5b',
  commonName: 'Tomate',
  vitalRadius: 10,
  position: { x: 50, y: 50 },
  sownAt: '2026-12-04'
});

const SEED_LOT_ID = '0b7f1c2e-5d4a-4c1b-9f3e-2a6d8e1f4b70';

describe('expandHolePlacements', () => {
  it('generates N items sharing the same holeId in a seedbed when seedsPerHole is 3', () => {
    const items = expandHolePlacements({
      input: BASE_INPUT,
      bedType: SEEDBED_TYPE,
      seedsPerHole: 3,
      seedLotId: SEED_LOT_ID
    });

    expect(items).toHaveLength(3);
    const firstHoleId = items[0].holeId;
    expect(firstHoleId).toBeDefined();
    expect(items.every((item) => item.holeId === firstHoleId)).toBe(true);
    expect(items.every((item) => item.seedLotId === SEED_LOT_ID)).toBe(true);
    expect(items.every((item) => item.plantId === BASE_INPUT.plantId)).toBe(
      true
    );
    expect(items.every((item) => item.bedId === BASE_INPUT.bedId)).toBe(true);
  });

  it('gives every seed of the hole the sowing day of the input', () => {
    const items = expandHolePlacements({
      input: BASE_INPUT,
      bedType: SEEDBED_TYPE,
      seedsPerHole: 3
    });

    expect(items.map((item) => item.sownAt)).toEqual([
      '2026-12-04',
      '2026-12-04',
      '2026-12-04'
    ]);
  });

  it('generates 1 item without holeId in a normal bed regardless of seedsPerHole', () => {
    const items = expandHolePlacements({
      input: BASE_INPUT,
      bedType: 'in_ground',
      seedsPerHole: 3,
      seedLotId: SEED_LOT_ID
    });

    expect(items).toHaveLength(1);
    expect(items[0].holeId).toBeUndefined();
    expect(items[0].position).toEqual(BASE_INPUT.position);
  });

  it('generates 1 item with holeId in a seedbed when seedsPerHole is 1', () => {
    const items = expandHolePlacements({
      input: BASE_INPUT,
      bedType: SEEDBED_TYPE,
      seedsPerHole: 1,
      seedLotId: SEED_LOT_ID
    });

    expect(items).toHaveLength(1);
    expect(items[0].holeId).toBeDefined();
    expect(items[0].seedLotId).toBe(SEED_LOT_ID);
    expect(items[0].position).toEqual(BASE_INPUT.position);
  });

  it('spreads seeds within a 1 cm radius around the hole center in a seedbed', () => {
    const items = expandHolePlacements({
      input: BASE_INPUT,
      bedType: SEEDBED_TYPE,
      seedsPerHole: 4
    });

    expect(items).toHaveLength(4);
    for (const item of items) {
      const distance = Math.hypot(
        item.position.x - BASE_INPUT.position.x,
        item.position.y - BASE_INPUT.position.y
      );
      expect(distance).toBeLessThanOrEqual(1);
    }
  });
});
