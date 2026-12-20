import { useCallback, useState } from 'react';

import {
  planCropRetirement,
  planSeedThinning,
  type CropRemovalPlan
} from '../../../../components/beds/layout/cropRetirementPlan';
import { todayCalendarDate } from '../../../../shared/utils/todayCalendarDate';
import type {
  ConfirmedCropRemoval,
  CropPlacementItem,
  CropRemoval,
  PlantingBed
} from '../../../../types/PlantInstance/plantPlacementTypes';

export interface UseLayoutCropRetirementParams {
  readonly selectedCrops: readonly CropPlacementItem[];
  readonly removeCrops: (ids: readonly string[], removal: CropRemoval) => void;
  readonly selectCropIds: (ids: ReadonlySet<string>) => void;
  readonly allCrops?: readonly CropPlacementItem[];
  readonly bedsById?: ReadonlyMap<string, PlantingBed>;
}
export interface LayoutCropRetirement {
  readonly canRetire: boolean;
  readonly isOpen: boolean;
  readonly plan: CropRemovalPlan;
  readonly open: () => void;
  readonly openThinning: (
    seed: CropPlacementItem,
    keep?: ReadonlySet<string>
  ) => void;
  readonly confirm: (removal: ConfirmedCropRemoval) => void;
  readonly cancel: () => void;
}

export function useLayoutCropRetirement({
  selectedCrops,
  removeCrops,
  selectCropIds,
  allCrops,
  bedsById
}: UseLayoutCropRetirementParams): LayoutCropRetirement {
  const [openPlan, setOpenPlan] = useState<CropRemovalPlan | null>(null);
  const [overrideKeep, setOverrideKeep] = useState<ReadonlySet<string> | null>(
    null
  );
  const livePlan = planCropRetirement(
    selectedCrops,
    todayCalendarDate(),
    allCrops,
    bedsById
  );

  const open = useCallback(() => {
    setOpenPlan(
      planCropRetirement(selectedCrops, todayCalendarDate(), allCrops, bedsById)
    );
    setOverrideKeep(null);
  }, [selectedCrops, allCrops, bedsById]);

  const openThinning = useCallback(
    (seed: CropPlacementItem, keep?: ReadonlySet<string>) => {
      setOpenPlan(planSeedThinning(seed));
      setOverrideKeep(keep ?? null);
    },
    []
  );

  const confirm = useCallback(
    (removal: ConfirmedCropRemoval) => {
      if (!openPlan) return;
      removeCrops(
        openPlan.toRemove.map((crop) => crop.id),
        removal
      );
      selectCropIds(overrideKeep ?? openPlan.keepSelected);
      setOpenPlan(null);
      setOverrideKeep(null);
    },
    [openPlan, overrideKeep, removeCrops, selectCropIds]
  );

  const cancel = useCallback(() => {
    setOpenPlan(null);
    setOverrideKeep(null);
  }, []);
  return {
    canRetire: livePlan.canRetire,
    isOpen: openPlan !== null,
    plan: openPlan ?? livePlan,
    open,
    openThinning,
    confirm,
    cancel
  };
}
