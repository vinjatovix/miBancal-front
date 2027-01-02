import { useState } from 'react';

import {
  extendPlantNumbers,
  type NumberedCrop,
  type PlantNumbers
} from '../../../../shared/utils/plantNumbers';
import type { CropPlacementItem } from '../../../../types/PlantInstance/plantPlacementTypes';
import type { CropsByBed, UnplacedByBed } from './layoutPlantingDraftOverlay';

const NO_NUMBERS: PlantNumbers = new Map();

interface PlantNumberSources {
  readonly cropsByBed: CropsByBed;
  readonly unplacedByBed: UnplacedByBed;
  readonly draftCropsByBed: CropsByBed;
}

function flatten<T extends NumberedCrop>(
  byBed: ReadonlyMap<string, readonly T[]>
): readonly T[] {
  return [...byBed.values()].flat();
}

function isUnsaved(crop: CropPlacementItem): boolean {
  return crop.isNew === true;
}

export function usePlantNumbers({
  cropsByBed,
  unplacedByBed,
  draftCropsByBed
}: PlantNumberSources): PlantNumbers {
  const [numbers, setNumbers] = useState(NO_NUMBERS);
  const savedNumbers = extendPlantNumbers(numbers, [
    ...flatten(cropsByBed),
    ...flatten(unplacedByBed)
  ]);
  const current = extendPlantNumbers(
    savedNumbers,
    flatten(draftCropsByBed).filter(isUnsaved)
  );
  if (current !== numbers) setNumbers(current);
  return current;
}
