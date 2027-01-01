import {
  resolveHoleSelection,
  type ActiveHoleSelection,
  type HoleGroupingBed
} from '../../../../shared/utils/sowingHole/holeSelection';
import type { CropPlacementItem } from '../../../../types/PlantInstance/plantPlacementTypes';

interface SettledHoleSources {
  readonly beds: readonly (HoleGroupingBed & { readonly id: string })[];
  readonly crops: readonly CropPlacementItem[];
  readonly settledCropIds: ReadonlySet<string>;
}

export function settledHoleOf({
  beds,
  crops,
  settledCropIds
}: SettledHoleSources): ActiveHoleSelection | null {
  return resolveHoleSelection(
    crops.filter(({ id }) => settledCropIds.has(id)),
    new Map(beds.map((bed) => [bed.id, bed]))
  );
}
