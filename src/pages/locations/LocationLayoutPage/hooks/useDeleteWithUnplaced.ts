import { useCallback } from 'react';

import type { UnplacedCrop } from '../../../../types/PlantInstance/plantPlacementTypes';

interface CropRemoval {
  readonly removeCrops: (ids: readonly string[]) => void;
}

interface ActionSelection {
  readonly actionCrops: readonly UnplacedCrop[];
}

interface SelectionClearing {
  readonly clearSelection: () => void;
}

export function useDeleteWithUnplaced(
  { removeCrops }: CropRemoval,
  { actionCrops }: ActionSelection,
  { clearSelection }: SelectionClearing
): () => void {
  return useCallback(() => {
    if (actionCrops.length === 0) return;
    removeCrops(actionCrops.map((crop) => crop.id));
    clearSelection();
  }, [removeCrops, actionCrops, clearSelection]);
}
