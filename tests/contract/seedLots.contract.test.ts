import { describe, expect, it } from 'vitest';

import type {
  CreateSeedLot,
  UpdateSeedLot
} from '../../src/types/SeedLot/SeedLot';
import {
  buildSeedLot,
  SEED_LOT_ID,
  SEED_LOT_PLANT_ID
} from '../fixtures/seedLots/buildSeedLot';
import { validateSchema } from './openApiContract';

const fullCreatePayload: CreateSeedLot = {
  id: SEED_LOT_ID,
  plantId: SEED_LOT_PLANT_ID,
  variety: 'Maravilla de las cuatro estaciones',
  origin: 'purchased',
  supplier: 'Vivero del barrio',
  purchasedAt: '2026-02-14',
  harvestedAt: '2025-09-10',
  expiresAt: '2028-12-31',
  season: '2026',
  notes: 'Sobre abierto en marzo'
};

const minimalCreatePayload: CreateSeedLot = {
  id: SEED_LOT_ID,
  plantId: SEED_LOT_PLANT_ID,
  origin: 'own'
};

const partialUpdatePayload: UpdateSeedLot = {
  variety: 'Reina de mayo',
  season: '2027',
  origin: 'exchange'
};

const clearFieldsUpdatePayload: UpdateSeedLot = {
  supplier: null,
  expiresAt: '2029-06-30',
  notes: null
};

describe('SeedLot schema', () => {
  it.each([
    ['complete seed lot', buildSeedLot()],
    [
      'minimal seed lot',
      buildSeedLot({
        variety: undefined,
        supplier: undefined,
        purchasedAt: undefined,
        harvestedAt: undefined,
        expiresAt: undefined,
        season: undefined,
        notes: undefined
      })
    ],
    ['seed lot from own harvest', buildSeedLot({ origin: 'own' })],
    ['seed lot from exchange', buildSeedLot({ origin: 'exchange' })]
  ])('accepts %s', (_label, seedLot) => {
    const violations = validateSchema('SeedLot', seedLot);

    expect(violations).toEqual([]);
  });

  it('rejects an unknown quantity property', () => {
    const seedLotWithQuantity = {
      ...buildSeedLot(),
      quantity: 50
    };

    const violations = validateSchema('SeedLot', seedLotWithQuantity);

    expect(violations.length).toBeGreaterThan(0);
  });
});

describe('CreateSeedLot schema', () => {
  it.each([
    ['full payload', fullCreatePayload],
    ['minimal payload', minimalCreatePayload]
  ])('accepts %s', (_label, payload) => {
    const violations = validateSchema('CreateSeedLot', payload);

    expect(violations).toEqual([]);
  });

  it('rejects an unknown quantity property', () => {
    const payloadWithQuantity = {
      ...fullCreatePayload,
      remainingQuantity: 10
    };

    const violations = validateSchema('CreateSeedLot', payloadWithQuantity);

    expect(violations.length).toBeGreaterThan(0);
  });

  it('rejects missing plantId', () => {
    const payloadWithoutPlant = {
      id: SEED_LOT_ID,
      origin: 'purchased'
    };

    const violations = validateSchema('CreateSeedLot', payloadWithoutPlant);

    expect(violations.length).toBeGreaterThan(0);
  });
});

describe('UpdateSeedLot schema', () => {
  it.each([
    ['partial update', partialUpdatePayload],
    ['clearing optional fields with null', clearFieldsUpdatePayload]
  ])('accepts %s', (_label, payload) => {
    const violations = validateSchema('UpdateSeedLot', payload);

    expect(violations).toEqual([]);
  });

  it('rejects plantId in update payload', () => {
    const payloadWithPlantId = {
      plantId: SEED_LOT_PLANT_ID,
      variety: 'Nueva variedad'
    };

    const violations = validateSchema('UpdateSeedLot', payloadWithPlantId);

    expect(violations.length).toBeGreaterThan(0);
  });

  it('rejects quantity in update payload', () => {
    const payloadWithQuantity = {
      quantity: 10
    };

    const violations = validateSchema('UpdateSeedLot', payloadWithQuantity);

    expect(violations.length).toBeGreaterThan(0);
  });
});
