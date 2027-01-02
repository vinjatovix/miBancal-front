import { t } from '../../../i18n/core/t.ts';
import { capitalizeFirstLetter } from '../../../shared/utils/capitalizeFirstLetter.ts';
import type { Plant } from '../../../types/Plants/Plant.ts';
import { formatMonthRanges } from './formatMonthRanges.ts';

export function plantMetadataName({
  identity
}: Pick<Plant, 'identity'>): string {
  const name = capitalizeFirstLetter(identity.name.primary);
  const scientificName = capitalizeFirstLetter(identity.scientificName ?? '');
  const addsScientificName =
    scientificName !== '' &&
    scientificName.toLowerCase() !== name.toLowerCase();

  return addsScientificName ? `${name} (${scientificName})` : name;
}

export function plantMetadataDescription(
  plant: Pick<Plant, 'identity'> & Partial<Pick<Plant, 'phenology'>>
): string {
  const sowing = formatMonthRanges(plant.phenology?.sowing?.months ?? []);
  const harvest = formatMonthRanges(plant.phenology?.harvest?.months ?? []);
  const hasCalendar = sowing !== '' || harvest !== '';

  return [
    `${plantMetadataName(plant)}.`,
    sowing && t('seo.record.plant.sowing', { months: sowing }),
    harvest && t('seo.record.plant.harvest', { months: harvest }),
    t(hasCalendar ? 'seo.record.plant.calendar' : 'seo.record.plant.care')
  ]
    .filter(Boolean)
    .join(' ');
}
