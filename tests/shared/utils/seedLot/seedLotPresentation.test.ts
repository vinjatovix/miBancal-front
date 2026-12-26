import { describe, expect, it } from 'vitest';

import {
  isSeedLotExpired,
  orderSeedLotsForSowing,
  seedLotLabel,
  seedLotOptionLabel
} from '../../../../src/shared/utils/seedLot/seedLotPresentation';
import { buildSeedLot } from '../../../fixtures/seedLots/buildSeedLot';

describe('seedLotLabel', () => {
  it('uses the variety as primary label when present', () => {
    const lot = buildSeedLot({
      variety: 'Reina de mayo',
      season: undefined,
      supplier: undefined,
      expiresAt: undefined
    });

    const label = seedLotLabel(lot);

    expect(label).toBe('Reina de mayo');
  });

  it.each([
    ['purchased', 'Comprado'],
    ['own', 'Propio'],
    ['exchange', 'Intercambio'],
    ['gift', 'gift']
  ])(
    'uses the origin %s translated as %s when variety is missing',
    (origin, expected) => {
      const lot = buildSeedLot({
        variety: undefined,
        origin: origin as never,
        season: undefined,
        supplier: undefined,
        expiresAt: undefined
      });

      const label = seedLotLabel(lot);

      expect(label).toBe(expected);
    }
  );

  it('appends season when present', () => {
    const lot = buildSeedLot({
      variety: 'Reina de mayo',
      season: '2026',
      supplier: undefined,
      expiresAt: undefined
    });

    const label = seedLotLabel(lot);

    expect(label).toBe('Reina de mayo · 2026');
  });

  it('appends supplier when present', () => {
    const lot = buildSeedLot({
      variety: 'Reina de mayo',
      season: undefined,
      supplier: 'Semillas Vivas',
      expiresAt: undefined
    });

    const label = seedLotLabel(lot);

    expect(label).toBe('Reina de mayo · Semillas Vivas');
  });

  it('appends expiration date when present', () => {
    const lot = buildSeedLot({
      variety: 'Reina de mayo',
      season: undefined,
      supplier: undefined,
      expiresAt: '2028-12-31'
    });

    const label = seedLotLabel(lot);

    expect(label).toBe('Reina de mayo · 2028-12-31');
  });

  it('combines variety, season, supplier, and expiration date in order', () => {
    const lot = buildSeedLot({
      variety: 'Maravilla',
      season: '2026',
      supplier: 'Vivero del barrio',
      expiresAt: '2028-12-31'
    });

    const label = seedLotLabel(lot);

    expect(label).toBe('Maravilla · 2026 · Vivero del barrio · 2028-12-31');
  });

  it('combines translated origin with all metadata when variety is absent', () => {
    const lot = buildSeedLot({
      variety: undefined,
      origin: 'purchased',
      season: '2026',
      supplier: 'Vivero del barrio',
      expiresAt: '2028-12-31'
    });

    const label = seedLotLabel(lot);

    expect(label).toBe('Comprado · 2026 · Vivero del barrio · 2028-12-31');
  });
});

describe('seedLotOptionLabel', () => {
  it.each([
    ['2026-12-25', 'Raf · 2026 · Vivero del barrio · 2026-12-25'],
    ['2026-12-24', 'Raf · 2026 · Vivero del barrio · 2026-12-24 (Caducado)']
  ])('marks a lot of %s only once it has expired', (expiresAt, label) => {
    const lot = buildSeedLot({ variety: 'Raf', expiresAt });

    expect(seedLotOptionLabel(lot, '2026-12-25')).toBe(label);
  });
});

describe('isSeedLotExpired', () => {
  const TODAY = '2026-12-14';

  it('returns true when expiresAt is strictly before today', () => {
    const lot = buildSeedLot({ expiresAt: '2026-12-13' });

    const expired = isSeedLotExpired(lot, TODAY);

    expect(expired).toBe(true);
  });

  it('returns false when expiresAt is today', () => {
    const lot = buildSeedLot({ expiresAt: TODAY });

    const expired = isSeedLotExpired(lot, TODAY);

    expect(expired).toBe(false);
  });

  it('returns false when expiresAt is in the future', () => {
    const lot = buildSeedLot({ expiresAt: '2026-12-15' });

    const expired = isSeedLotExpired(lot, TODAY);

    expect(expired).toBe(false);
  });

  it('returns false when expiresAt is undefined', () => {
    const lot = buildSeedLot({ expiresAt: undefined });

    const expired = isSeedLotExpired(lot, TODAY);

    expect(expired).toBe(false);
  });
});

describe('orderSeedLotsForSowing', () => {
  const TODAY = '2026-12-14';

  it('places expired lots at the end while preserving relative order of both groups', () => {
    const active1 = buildSeedLot({ id: 'a1', expiresAt: '2027-01-01' });
    const expired1 = buildSeedLot({ id: 'e1', expiresAt: '2025-01-01' });
    const active2 = buildSeedLot({ id: 'a2', expiresAt: undefined });
    const expired2 = buildSeedLot({ id: 'e2', expiresAt: '2026-12-01' });

    const result = orderSeedLotsForSowing(
      [active1, expired1, active2, expired2],
      TODAY
    );

    expect(result.map((l) => l.id)).toEqual(['a1', 'a2', 'e1', 'e2']);
  });

  it('keeps original order when no lots are expired', () => {
    const lot1 = buildSeedLot({ id: '1', expiresAt: '2027-01-01' });
    const lot2 = buildSeedLot({ id: '2', expiresAt: '2028-01-01' });

    const result = orderSeedLotsForSowing([lot1, lot2], TODAY);

    expect(result.map((l) => l.id)).toEqual(['1', '2']);
  });
});
