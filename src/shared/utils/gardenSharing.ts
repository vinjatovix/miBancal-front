import { t } from '../../i18n/core/t';
import '../../i18n/messages/journal';
import { LOCATION_PERMISSIONS } from '../../types/Location/Location';
import type { BedOption } from './gardenLookup';

export const DELETED_ACCOUNT_HOLDER = 'deleted-account-holder';
export const SYSTEM_ACCOUNT_HOLDER = 'system';

export function personName(name?: string | null): string | undefined {
  if (!name || name === SYSTEM_ACCOUNT_HOLDER) return undefined;
  if (name === DELETED_ACCOUNT_HOLDER) {
    return t('journal.sharing.deletedAccount');
  }
  return name;
}

export function sharedBadge(ownerUsername?: string | null): string {
  const resolved = personName(ownerUsername);
  return resolved
    ? t('journal.sharing.badgeWithOwner', { owner: resolved })
    : t('journal.sharing.badge');
}

export function bedInLocation(bedName: string, locationName?: string): string {
  return locationName ? `${bedName} · ${locationName}` : bedName;
}

export function formatSharedBedOption(bed: BedOption): string {
  const base = bedInLocation(bed.name, bed.locationName);

  if (bed.permission !== LOCATION_PERMISSIONS.editor) {
    return base;
  }

  const owner = personName(bed.ownerUsername);
  return owner
    ? t('journal.sharing.bedOptionWithOwner', { base, owner })
    : t('journal.sharing.bedOptionWithoutOwner', { base });
}
