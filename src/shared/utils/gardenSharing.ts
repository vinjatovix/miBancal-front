import { t } from '../../i18n/core/t';
import '../../i18n/messages/journal';

export const DELETED_ACCOUNT_HOLDER = 'deleted-account-holder';

export function personName(name?: string | null): string | undefined {
  if (!name || name === 'system') return undefined;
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
