import '../../../../i18n/messages/cropDetails';
import { t } from '../../../../i18n/core/t';

export function cropCountText(count: number): string {
  return count === 1
    ? t('cropDetails.count_one')
    : t('cropDetails.count', { count });
}
