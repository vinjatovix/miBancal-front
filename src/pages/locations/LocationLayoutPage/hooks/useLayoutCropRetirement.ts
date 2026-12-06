import { useCallback, useState } from 'react';

import {
  planCropRetirement,
  type CropRetirementPlan
} from '../../../../components/beds/layout/cropRetirementPlan';
import { todayCalendarDate } from '../../../../shared/utils/todayCalendarDate';
import type {
  CropPlacementItem,
  CropRemoval,
  CropRetirement
} from '../../../../types/PlantInstance/plantPlacementTypes';

export interface UseLayoutCropRetirementParams {
  readonly selectedCrops: readonly CropPlacementItem[];
  readonly removeCrops: (ids: readonly string[], removal: CropRemoval) => void;
  readonly selectCropIds: (ids: ReadonlySet<string>) => void;
}

export interface LayoutCropRetirement {
  readonly canRetire: boolean;
  readonly isOpen: boolean;
  readonly plan: CropRetirementPlan;
  readonly open: () => void;
  readonly confirm: (retirement: CropRetirement) => void;
  readonly cancel: () => void;
}

export function useLayoutCropRetirement({
  selectedCrops,
  removeCrops,
  selectCropIds
}: UseLayoutCropRetirementParams): LayoutCropRetirement {
  const [openPlan, setOpenPlan] = useState<CropRetirementPlan | null>(null);
  const livePlan = planCropRetirement(selectedCrops, todayCalendarDate());

  const open = useCallback(() => {
    setOpenPlan(planCropRetirement(selectedCrops, todayCalendarDate()));
  }, [selectedCrops]);

  const confirm = useCallback(
    (retirement: CropRetirement) => {
      if (!openPlan) return;
      removeCrops(
        openPlan.toRemove.map((crop) => crop.id),
        retirement
      );
      selectCropIds(openPlan.keepSelected);
      setOpenPlan(null);
    },
    [openPlan, removeCrops, selectCropIds]
  );

  const cancel = useCallback(() => setOpenPlan(null), []);

  return {
    canRetire: livePlan.canRetire,
    isOpen: openPlan !== null,
    plan: openPlan ?? livePlan,
    open,
    confirm,
    cancel
  };
}
