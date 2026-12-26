import { useCallback, useEffect, useRef } from 'react';

import { useToast } from '../../../../shared/toast/useToast';
import type { CropPlacementItem } from '../../../../types/PlantInstance/plantPlacementTypes';
import { findCrop, type SaveConflictMark } from './layoutSaveFailure';
import {
  TRANSPLANT_FAILURES,
  type TransplantFailure
} from './transplantFailure';
import { transplantFailureFeedback } from './transplantFailureFeedback';

type CropsByBed = ReadonlyMap<string, readonly CropPlacementItem[]>;
type ReportSaveConflict = (mark: SaveConflictMark | null) => void;

export interface UseTransplantFailureReactionParams {
  readonly effectiveCropsByBed: CropsByBed;
  readonly reportSaveConflict: ReportSaveConflict;
  readonly removeDestination: (bedId: string) => void;
}

interface NotLivingCulprit {
  readonly cropId: string;
  readonly crops: CropsByBed;
}

function reportCulprit(
  crops: CropsByBed,
  cropId: string,
  report: ReportSaveConflict
): void {
  const crop = findCrop(crops, cropId);
  if (!crop) return;
  report({
    cropId: crop.id,
    position: crop.position,
    growthStatus: crop.growthStatus
  });
}

function useNotLivingMark(
  effectiveCropsByBed: CropsByBed,
  reportSaveConflict: ReportSaveConflict
) {
  const cropsRef = useRef(effectiveCropsByBed);
  const culpritRef = useRef<NotLivingCulprit | null>(null);

  useEffect(() => {
    cropsRef.current = effectiveCropsByBed;
    const culprit = culpritRef.current;
    if (!culprit || culprit.crops === effectiveCropsByBed) return;
    culpritRef.current = null;
    reportCulprit(effectiveCropsByBed, culprit.cropId, reportSaveConflict);
  }, [effectiveCropsByBed, reportSaveConflict]);

  return useCallback(
    (cropId: string | undefined) => {
      if (!cropId) return;
      const crops = cropsRef.current;
      culpritRef.current = { cropId, crops };
      reportCulprit(crops, cropId, reportSaveConflict);
    },
    [reportSaveConflict]
  );
}

export function useTransplantFailureReaction({
  effectiveCropsByBed,
  reportSaveConflict,
  removeDestination
}: UseTransplantFailureReactionParams) {
  const { showToast } = useToast();
  const markNotLiving = useNotLivingMark(
    effectiveCropsByBed,
    reportSaveConflict
  );

  return useCallback(
    (failure: TransplantFailure, destinationId: string) => {
      if (failure.kind === TRANSPLANT_FAILURES.destinationGone)
        removeDestination(destinationId);
      if (failure.kind === TRANSPLANT_FAILURES.notLiving)
        markNotLiving(failure.cropId);
      if (failure.kind !== TRANSPLANT_FAILURES.invalidDay) {
        showToast(transplantFailureFeedback(failure));
      }
    },
    [removeDestination, markNotLiving, showToast]
  );
}
