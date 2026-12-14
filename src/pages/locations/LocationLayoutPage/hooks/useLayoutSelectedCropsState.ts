import { useCallback, useMemo } from 'react';

import type { CropGrowthStatus } from '../../../../types/PlantInstance/PlantInstance';
import type {
  CropPlacementItem,
  PlantingBed
} from '../../../../types/PlantInstance/plantPlacementTypes';
import { useLayoutCropRetirement } from './useLayoutCropRetirement';

export interface UseLayoutSelectedCropsStateParams {
  readonly selectedCropIds: ReadonlySet<string>;
  readonly effectiveCropsByBed: ReadonlyMap<
    string,
    readonly CropPlacementItem[]
  >;
  readonly changeCropsStatus: (
    ids: readonly string[],
    status: CropGrowthStatus
  ) => void;
  readonly removeCrops: (ids: readonly string[]) => void;
  readonly selectCropIds: (ids: ReadonlySet<string>) => void;
  readonly bedsById: ReadonlyMap<string, PlantingBed>;
}

export function useLayoutSelectedCropsState({
  selectedCropIds,
  effectiveCropsByBed,
  changeCropsStatus,
  removeCrops,
  selectCropIds,
  bedsById
}: UseLayoutSelectedCropsStateParams) {
  const allCrops = useMemo(
    () => [...effectiveCropsByBed.values()].flat(),
    [effectiveCropsByBed]
  );

  const selectedCrops = useMemo(
    () => allCrops.filter((crop) => selectedCropIds.has(crop.id)),
    [selectedCropIds, allCrops]
  );

  const selectedCrop =
    selectedCropIds.size === 1 && selectedCrops.length === 1
      ? selectedCrops[0]
      : null;
  const selectedCropId = selectedCrop?.id ?? null;

  const changeSelectedCropsStatus = useCallback(
    (status: CropGrowthStatus) => {
      changeCropsStatus(
        selectedCrops.map((crop) => crop.id),
        status
      );
    },
    [selectedCrops, changeCropsStatus]
  );

  const retirement = useLayoutCropRetirement({
    selectedCrops,
    removeCrops,
    selectCropIds,
    allCrops,
    bedsById
  });

  return {
    allCrops,
    selectedCrops,
    selectedCrop,
    selectedCropId,
    changeSelectedCropsStatus,
    retirement
  };
}
