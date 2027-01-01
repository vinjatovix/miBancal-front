import { useEffect } from 'react';

import type {
  CropRemovals,
  UnplacedCrop
} from '../../../../../types/PlantInstance/plantPlacementTypes';
import { reconcileCorrections } from '../correctionReconciliation';
import type { CropDetailsById } from '../layoutPlantingDraftCorrections';
import type { CropCorrectionState } from '../useCropCorrectionState';
import {
  LOSS_CAUSES,
  useLostCorrectionsNotice
} from './useLostCorrectionsNotice';

interface UseLostCorrectionsParams {
  readonly isSettled: boolean;
  readonly correctionState: CropCorrectionState;
  readonly removals: CropRemovals;
  readonly detailsById: CropDetailsById;
  readonly serverById: ReadonlyMap<string, UnplacedCrop>;
  readonly today: string;
}

export function useLostCorrections({
  isSettled,
  correctionState: { corrections, setCorrections },
  removals,
  detailsById,
  serverById,
  today
}: UseLostCorrectionsParams): void {
  const notifyLost = useLostCorrectionsNotice(LOSS_CAUSES.changedElsewhere);

  useEffect(() => {
    if (!isSettled) return;
    const { kept, lost } = reconcileCorrections(
      corrections,
      removals,
      detailsById,
      serverById,
      today
    );
    setCorrections(kept);
    notifyLost(lost);
  }, [
    isSettled,
    corrections,
    setCorrections,
    removals,
    detailsById,
    serverById,
    today,
    notifyLost
  ]);
}
