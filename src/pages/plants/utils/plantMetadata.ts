import { t } from '../../../i18n/core/t';
import { capitalizeFirstLetter } from '../../../shared/utils/capitalizeFirstLetter';
import type { Plant } from '../../../types/Plants/Plant';
import { formatMonthRanges } from './formatMonthRanges';

export function plantMetadataName({ identity }: Plant): string {
  const name = capitalizeFirstLetter(identity.name.primary);
  const scientificName = capitalizeFirstLetter(identity.scientificName ?? '');
  const addsScientificName =
    scientificName !== '' &&
    scientificName.toLowerCase() !== name.toLowerCase();

  return addsScientificName ? `${name} (${scientificName})` : name;
}

export function plantMetadataDescription(plant: Plant): string {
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
