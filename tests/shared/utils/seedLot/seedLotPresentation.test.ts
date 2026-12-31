import { describe, expect, it } from 'vitest';

import {
  isSeedLotExpired,
  orderSeedLotsForSowing,
  seedLotExpiryText,
  seedLotLabel,
  seedLotOptions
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

describe('seedLotOptions', () => {
  const TODAY = '2026-12-25';
  const labelsOf = (lots: Parameters<typeof seedLotOptions>[0]) =>
    seedLotOptions(lots, TODAY).map(({ label }) => label);

  it('leaves the date out and marks the expired lots, which go last', () => {
    const expired = buildSeedLot({
      id: 'old',
      variety: 'Raf',
      expiresAt: '2026-12-24'
    });
    const current = buildSeedLot({
      id: 'new',
      variety: 'Pera',
      expiresAt: TODAY
    });

    expect(seedLotOptions([expired, current], TODAY)).toEqual([
      { value: 'new', label: 'Pera · 2026 · Vivero del barrio' },
      { value: 'old', label: 'Raf · 2026 · Vivero del barrio (Caducado)' }
    ]);
  });

  it('keeps the date of the lots that would read the same', () => {
    const [first, second, third] = ['2027-01-31', '2028-01-31', undefined].map(
      (expiresAt, index) =>
        buildSeedLot({ id: `lot-${index}`, variety: 'Raf', expiresAt })
    );
    const other = buildSeedLot({
      id: 'other',
      variety: 'Pera',
      expiresAt: '2028-01-31'
    });

    expect(labelsOf([first, second, third, other])).toEqual([
      'Raf · 2026 · Vivero del barrio · 2027-01-31',
      'Raf · 2026 · Vivero del barrio · 2028-01-31',
      'Raf · 2026 · Vivero del barrio',
      'Pera · 2026 · Vivero del barrio'
    ]);
  });

  it('does not need the date when only one of two equal lots has expired', () => {
    const lots = ['2026-12-24', '2028-01-31'].map((expiresAt, index) =>
      buildSeedLot({ id: `lot-${index}`, variety: 'Raf', expiresAt })
    );

    expect(labelsOf(lots)).toEqual([
      'Raf · 2026 · Vivero del barrio',
      'Raf · 2026 · Vivero del barrio (Caducado)'
    ]);
  });
});

describe('seedLotExpiryText', () => {
  it.each([
    ['2026-12-31', 'Caduca el 31 de diciembre'],
    ['2028-11-30', 'Caduca el 30 de noviembre de 2028'],
    ['2026-12-24', 'Caducó el 24 de diciembre'],
    [undefined, undefined]
  ])('reads the expiry %s as %s', (expiresAt, text) => {
    const lot = buildSeedLot({ expiresAt });

    expect(seedLotExpiryText([lot], lot.id, '2026-12-25')).toBe(text);
  });

  it('says nothing without a chosen lot', () => {
    expect(
      seedLotExpiryText([buildSeedLot()], '', '2026-12-25')
    ).toBeUndefined();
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
