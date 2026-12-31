import { t } from '../../../i18n/core/t';
import '../../../i18n/messages/seeds';
import type { SeedLot } from '../../../types/SeedLot/SeedLot';
import { formatCalendarDay } from '../calendarDay';

export interface SeedLotOption {
  readonly value: string;
  readonly label: string;
}

const LABEL_SEPARATOR = ' · ';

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

type LabelledLot = Pick<
  SeedLot,
  'variety' | 'origin' | 'season' | 'supplier' | 'expiresAt'
>;

function lotLabelWithoutExpiry(lot: Omit<LabelledLot, 'expiresAt'>): string {
  const primary = lot.variety?.trim() || seedLotOriginLabel(lot.origin);
  const details = [lot.season, lot.supplier]
    .map((part) => part?.trim())
    .filter((part): part is string => Boolean(part));

  return [primary, ...details].join(LABEL_SEPARATOR);
}

export function seedLotLabel(lot: LabelledLot): string {
  const label = lotLabelWithoutExpiry(lot);
  return lot.expiresAt ? [label, lot.expiresAt].join(LABEL_SEPARATOR) : label;
}

export function isSeedLotExpired(
  lot: Pick<SeedLot, 'expiresAt'>,
  today: string
): boolean {
  if (!lot.expiresAt) return false;
  return lot.expiresAt < today;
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

export function seedLotOptions(
  lots: readonly SeedLot[],
  today: string
): readonly SeedLotOption[] {
  const withTag = (label: string, lot: SeedLot) =>
    isSeedLotExpired(lot, today)
      ? `${label} (${t('seeds.sowing.lot_expired_tag')})`
      : label;
  const shortLabel = (lot: SeedLot) => withTag(lotLabelWithoutExpiry(lot), lot);
  const shortLabels = lots.map(shortLabel);
  const isRepeated = (label: string) =>
    shortLabels.indexOf(label) !== shortLabels.lastIndexOf(label);
  return orderSeedLotsForSowing(lots, today).map((lot) => ({
    value: lot.id,
    label: isRepeated(shortLabel(lot))
      ? withTag(seedLotLabel(lot), lot)
      : shortLabel(lot)
  }));
}

export function seedLotExpiryText(
  lots: readonly SeedLot[],
  lotId: string,
  today: string
): string | undefined {
  const lot = lots.find(({ id }) => id === lotId);
  if (!lot?.expiresAt) return undefined;
  const day = formatCalendarDay(lot.expiresAt, today);
  return isSeedLotExpired(lot, today)
    ? t('seeds.sowing.lot_expired_on', { day })
    : t('seeds.sowing.lot_expires', { day });
}
