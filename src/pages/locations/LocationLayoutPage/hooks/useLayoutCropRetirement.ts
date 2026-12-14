import { useCallback, useState } from 'react';

import {
  planCropRetirement,
  type CropRetirementPlan
} from '../../../../components/beds/layout/cropRetirementPlan';
import { todayCalendarDate } from '../../../../shared/utils/todayCalendarDate';
import type {
  CropPlacementItem,
  CropRemoval,
  CropRetirement,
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
  readonly plan: CropRetirementPlan;
  readonly open: () => void;
  readonly openFor: (
    crops: readonly CropPlacementItem[],
    keep?: ReadonlySet<string>
  ) => void;
  readonly confirm: (retirement: CropRetirement) => void;
  readonly cancel: () => void;
}

export function useLayoutCropRetirement({
  selectedCrops,
  removeCrops,
  selectCropIds,
  allCrops,
  bedsById
}: UseLayoutCropRetirementParams): LayoutCropRetirement {
  const [openPlan, setOpenPlan] = useState<CropRetirementPlan | null>(null);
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

  const openFor = useCallback(
    (crops: readonly CropPlacementItem[], keep?: ReadonlySet<string>) => {
      setOpenPlan(planCropRetirement(crops, todayCalendarDate()));
      setOverrideKeep(keep ?? null);
    },
    []
  );

  const confirm = useCallback(
    (retirement: CropRetirement) => {
      if (!openPlan) return;
      removeCrops(
        openPlan.toRemove.map((crop) => crop.id),
        retirement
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
    openFor,
    confirm,
    cancel
  };
}
