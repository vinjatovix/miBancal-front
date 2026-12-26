import { t } from '../../../i18n/core/t';
import '../../../i18n/messages/seeds';
import type { SeedLot } from '../../../types/SeedLot/SeedLot';

export function seedLotOriginLabel(origin: string): string {
  switch (origin) {
    case 'purchased':
      return t('seeds.origin.purchased');
    case 'own':
      return t('seeds.origin.own');
    case 'exchange':
      return t('seeds.origin.exchange');
    default:
      return origin;
  }
}

export function seedLotLabel(
  lot: Pick<SeedLot, 'variety' | 'origin' | 'season' | 'supplier' | 'expiresAt'>
): string {
  const primary = lot.variety?.trim() || seedLotOriginLabel(lot.origin);
  const details = [lot.season, lot.supplier, lot.expiresAt]
    .map((part) => part?.trim())
    .filter((part): part is string => Boolean(part));

  return [primary, ...details].join(' · ');
}

export function isSeedLotExpired(
  lot: Pick<SeedLot, 'expiresAt'>,
  today: string
): boolean {
  if (!lot.expiresAt) return false;
  return lot.expiresAt < today;
}

export function seedLotOptionLabel(
  lot: Parameters<typeof seedLotLabel>[0],
  today: string
): string {
  const label = seedLotLabel(lot);
  return isSeedLotExpired(lot, today)
    ? `${label} (${t('seeds.sowing.lot_expired_tag')})`
    : label;
}

export function orderSeedLotsForSowing(
  lots: readonly SeedLot[],
  today: string
): readonly SeedLot[] {
  const active: SeedLot[] = [];
  const expired: SeedLot[] = [];
  for (const lot of lots) {
    if (isSeedLotExpired(lot, today)) {
      expired.push(lot);
    } else {
      active.push(lot);
    }
  }
  return [...active, ...expired];
}
