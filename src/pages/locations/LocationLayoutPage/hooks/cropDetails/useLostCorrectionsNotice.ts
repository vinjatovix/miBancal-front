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

export const LOSS_CAUSES = {
  changedElsewhere: 'changedElsewhere',
  alreadySaved: 'alreadySaved'
} as const;

type LossCause = (typeof LOSS_CAUSES)[keyof typeof LOSS_CAUSES];

const CAUSE_MESSAGES = {
  [LOSS_CAUSES.changedElsewhere]: 'cropDetails.lost.message',
  [LOSS_CAUSES.alreadySaved]: 'cropDetails.lost.already_saved'
} as const satisfies Record<LossCause, string>;

const ITEM_SEPARATOR = '; ';

function lostMessage(
  lost: readonly LostCorrection[],
  cause: LossCause
): string {
  const items = lost.flatMap(({ cropName, fields }) => {
    const labels = new Set(fields.map((field) => FIELD_LABELS[field]));
    return [...labels].map((label) =>
      t('cropDetails.lost.item', { name: cropName, field: t(label) })
    );
  });
  return t(CAUSE_MESSAGES[cause], { items: items.join(ITEM_SEPARATOR) });
}

export function useLostCorrectionsNotice(cause: LossCause) {
  const { showToast } = useToastActions();
  return useCallback(
    (lost: readonly LostCorrection[]): void => {
      if (lost.length === 0) return;
      showToast({
        message: lostMessage(lost, cause),
        variant: TOAST_VARIANTS.warning
      });
    },
    [showToast, cause]
  );
}
