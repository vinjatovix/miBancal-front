import { t } from '../../../../i18n/core/t';
import '../../../../i18n/messages/cropDetails';
import type { CropTextControl } from './cropDetailsTypes';

export function cropValueHint({
  isMixed,
  eraseAll
}: CropTextControl): string | undefined {
  if (eraseAll?.isPending) return t('cropDetails.eraseAll.pending');
  return isMixed ? t('cropDetails.mixed') : undefined;
}
