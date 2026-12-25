import { useEffect } from 'react';

import '../../../../../i18n/messages/cropDetails';
import { t } from '../../../../../i18n/core/t';
import { TOAST_VARIANTS } from '../../../../../shared/toast/toastStore';
import { useToastActions } from '../../../../../shared/toast/useToast';
import type {
  CropRemovals,
  UnplacedCrop
} from '../../../../../types/PlantInstance/plantPlacementTypes';
import {
  reconcileCorrections,
  type CorrectedField,
  type CropDetailsById,
  type LostCorrection
} from '../layoutPlantingDraftCorrections';
import type { CropCorrectionState } from '../useCropCorrectionState';

const FIELD_LABELS = {
  sownAt: 'cropDetails.sowingDay.label'
} as const satisfies Record<CorrectedField, string>;

const ITEM_SEPARATOR = '; ';

interface UseLostCorrectionsParams {
  readonly isSettled: boolean;
  readonly correctionState: CropCorrectionState;
  readonly removals: CropRemovals;
  readonly detailsById: CropDetailsById;
  readonly serverById: ReadonlyMap<string, UnplacedCrop>;
}

function lostMessage(lost: readonly LostCorrection[]): string {
  const items = lost.flatMap(({ cropName, fields }) =>
    fields.map((field) =>
      t('cropDetails.lost.item', {
        name: cropName,
        field: t(FIELD_LABELS[field])
      })
    )
  );
  return t('cropDetails.lost.message', { items: items.join(ITEM_SEPARATOR) });
}

export function useLostCorrections({
  isSettled,
  correctionState: { corrections, setCorrections },
  removals,
  detailsById,
  serverById
}: UseLostCorrectionsParams): void {
  const { showToast } = useToastActions();

  useEffect(() => {
    if (!isSettled) return;
    const { kept, lost } = reconcileCorrections(
      corrections,
      removals,
      detailsById,
      serverById
    );
    setCorrections(kept);
    if (lost.length === 0) return;
    showToast({ message: lostMessage(lost), variant: TOAST_VARIANTS.warning });
  }, [
    isSettled,
    corrections,
    setCorrections,
    removals,
    detailsById,
    serverById,
    showToast
  ]);
}
