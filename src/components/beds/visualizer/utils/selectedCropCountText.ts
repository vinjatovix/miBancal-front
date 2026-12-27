import { t } from '../../../../i18n/core/t';

export function selectedCropCountText(count: number): string {
  return count === 1
    ? t('bed.placement.group_selected_count_one')
    : t('bed.placement.group_selected_count', { count: String(count) });
}
