import { useCallback } from 'react';

import '../../../../../i18n/messages/cropDetails';
import { t } from '../../../../../i18n/core/t';
import { TOAST_VARIANTS } from '../../../../../shared/toast/toastStore';
import { useToastActions } from '../../../../../shared/toast/useToast';
import type {
  CorrectedField,
  LostCorrection
} from '../layoutPlantingDraftCorrections';

const FIELD_LABELS = {
  sownAt: 'cropDetails.sowingDay.label',
  sownHere: 'cropDetails.origin.field',
  boughtSeedling: 'cropDetails.origin.field',
  seedLotId: 'cropDetails.lot.label',
  variety: 'cropDetails.variety.label',
  notes: 'cropDetails.notes.label'
} as const satisfies Record<CorrectedField, string>;

const ITEM_SEPARATOR = '; ';

function lostMessage(lost: readonly LostCorrection[]): string {
  const items = lost.flatMap(({ cropName, fields }) => {
    const labels = new Set(fields.map((field) => FIELD_LABELS[field]));
    return [...labels].map((label) =>
      t('cropDetails.lost.item', { name: cropName, field: t(label) })
    );
  });
  return t('cropDetails.lost.message', { items: items.join(ITEM_SEPARATOR) });
}

export function useLostCorrectionsNotice() {
  const { showToast } = useToastActions();
  return useCallback(
    (lost: readonly LostCorrection[]): void => {
      if (lost.length === 0) return;
      showToast({
        message: lostMessage(lost),
        variant: TOAST_VARIANTS.warning
      });
    },
    [showToast]
  );
}
