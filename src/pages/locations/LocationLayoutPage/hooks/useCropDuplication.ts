import { useCallback } from 'react';

import type { ResolvedBed } from '../../../../components/beds/layout/utils/layoutTypes';
import type {
  CropPlacementItem,
  LayoutCreateInput
} from '../../../../types/PlantInstance/plantPlacementTypes';
import { duplicateSelectedCropsAction } from './duplicateSelectionAction';
import { useDuplicatedLotCheck } from './useDuplicatedLotCheck';

interface UseCropDuplicationParams {
  readonly selectedCropIds: ReadonlySet<string>;
  readonly setSelectedCropIds: (ids: ReadonlySet<string>) => void;
  readonly activeCrops: readonly CropPlacementItem[];
  readonly beds: readonly ResolvedBed[];
  readonly cropsByBed: ReadonlyMap<string, readonly CropPlacementItem[]>;
  readonly addCrops: (
    inputs: readonly LayoutCreateInput[]
  ) => readonly string[];
}

export function useCropDuplication({
  selectedCropIds,
  setSelectedCropIds,
  activeCrops,
  beds,
  cropsByBed,
  addCrops
}: UseCropDuplicationParams): () => void {
  const { checkDeletedLots } = useDuplicatedLotCheck();

  return useCallback(() => {
    const targetCrops = activeCrops.filter((c) => selectedCropIds.has(c.id));
    const hasLots = targetCrops.some((c) => Boolean(c.seedLotId));

    const performDuplicate = (deletedLotIds?: ReadonlySet<string>) => {
      const ids = duplicateSelectedCropsAction({
        selectedCropIds,
        activeCrops,
        beds,
        cropsByBed,
        addCrops,
        deletedLotIds
      });
      if (ids.length > 0) setSelectedCropIds(new Set(ids));
    };

    if (!hasLots) {
      performDuplicate();
      return;
    }

    void checkDeletedLots(targetCrops).then(performDuplicate);
  }, [
    selectedCropIds,
    activeCrops,
    beds,
    cropsByBed,
    addCrops,
    checkDeletedLots,
    setSelectedCropIds
  ]);
}
