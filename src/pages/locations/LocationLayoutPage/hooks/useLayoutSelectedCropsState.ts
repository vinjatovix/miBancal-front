import { useCallback, useMemo } from 'react';

import { t } from '../../../../i18n/core/t';
import '../../../../i18n/messages/transplant';
import type { CropGrowthStatus } from '../../../../types/PlantInstance/PlantInstance';
import type {
  CropPlacementItem,
  PlantingBed,
  UnplacedCrop
} from '../../../../types/PlantInstance/plantPlacementTypes';
import { useLayoutCropRetirement } from './useLayoutCropRetirement';

const NO_UNPLACED: ReadonlyMap<string, readonly UnplacedCrop[]> = new Map();

export interface UseLayoutSelectedCropsStateParams {
  readonly selectedCropIds: ReadonlySet<string>;
  readonly effectiveCropsByBed: ReadonlyMap<
    string,
    readonly CropPlacementItem[]
  >;
  readonly effectiveUnplacedByBed?: ReadonlyMap<
    string,
    readonly UnplacedCrop[]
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
  effectiveUnplacedByBed = NO_UNPLACED,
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

  const selectedUnplacedCrops = useMemo(
    () =>
      [...effectiveUnplacedByBed.values()]
        .flat()
        .filter((crop) => selectedCropIds.has(crop.id)),
    [selectedCropIds, effectiveUnplacedByBed]
  );

  const actionCrops: readonly UnplacedCrop[] = useMemo(
    () => [...selectedCrops, ...selectedUnplacedCrops],
    [selectedCrops, selectedUnplacedCrops]
  );

  const duplicateBlockedReason =
    selectedUnplacedCrops.length > 0
      ? t('transplant.unplaced.duplicate_blocked')
      : undefined;

  const selectedCrop =
    selectedCropIds.size === 1 && selectedCrops.length === 1
      ? selectedCrops[0]
      : null;
  const selectedCropId = selectedCrop?.id ?? null;

  const changeSelectedCropsStatus = useCallback(
    (status: CropGrowthStatus) => {
      changeCropsStatus(
        actionCrops.map((crop) => crop.id),
        status
      );
    },
    [actionCrops, changeCropsStatus]
  );

  const retirement = useLayoutCropRetirement({
    selectedCrops: actionCrops,
    removeCrops,
    selectCropIds,
    allCrops,
    bedsById
  });

  return {
    allCrops,
    selectedCrops,
    selectedUnplacedCrops,
    actionCrops,
    duplicateBlockedReason,
    selectedCrop,
    selectedCropId,
    changeSelectedCropsStatus,
    retirement
  };
}
