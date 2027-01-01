import type { UnplacedCropsPanelGroup } from '../../../../components/beds/layout/UnplacedCropsPanel';
import type { ResolvedBed } from '../../../../components/beds/layout/utils/layoutTypes';
import type { UnplacedCrop } from '../../../../types/PlantInstance/plantPlacementTypes';

export function unplacedGroupsOf(
  beds: readonly Pick<ResolvedBed, 'id' | 'name'>[],
  unplacedByBed: ReadonlyMap<string, readonly UnplacedCrop[]>
): readonly UnplacedCropsPanelGroup[] {
  return beds.map((bed) => ({
    bedId: bed.id,
    bedName: bed.name,
    crops: (unplacedByBed.get(bed.id) ?? []).map((crop) => ({
      id: crop.id,
      plantName: crop.commonName
    }))
  }));
}

export function unplacedTotal(
  groups: readonly UnplacedCropsPanelGroup[]
): number {
  return groups.reduce((total, { crops }) => total + crops.length, 0);
}
