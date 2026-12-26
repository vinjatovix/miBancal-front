import '../../../../../i18n/messages/cropDetails';
import { t } from '../../../../../i18n/core/t';
import {
  CROP_DETAILS_STATUSES,
  type CropDetailsStatus
} from '../../../../../components/beds/layout/CropDetailsCard/cropDetailsTypes';

export function duplicateBlockReason(
  status: CropDetailsStatus
): string | undefined {
  return status === CROP_DETAILS_STATUSES.loading
    ? t('cropDetails.duplicate.loading')
    : undefined;
}
