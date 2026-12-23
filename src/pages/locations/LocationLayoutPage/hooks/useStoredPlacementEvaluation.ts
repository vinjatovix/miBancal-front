import { useCallback } from 'react';

import type { ResolvedBed } from '../../../../components/beds/layout/utils/layoutTypes';
import type { Coordinates } from '../../../../types/PlantInstance/PlantInstance';
import type { CropPlacementItem } from '../../../../types/PlantInstance/plantPlacementTypes';
import { evaluateStoredPlacement } from './layoutPlantingOperations';

export function useStoredPlacementEvaluation(
  cropsByBed: ReadonlyMap<string, readonly CropPlacementItem[]>
) {
  return useCallback(
    (
      bed: ResolvedBed,
      stored: Coordinates,
      vitalRadius: number,
      ignoreCropId?: string
    ) =>
      evaluateStoredPlacement(
        bed,
        stored,
        vitalRadius,
        cropsByBed.get(bed.id) ?? [],
        ignoreCropId
      ),
    [cropsByBed]
  );
}
