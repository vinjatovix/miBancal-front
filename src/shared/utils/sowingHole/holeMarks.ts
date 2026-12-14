import type { Coordinates } from '../../../types/PlantInstance/PlantInstance';
import type { CropPlacementItem } from '../../../types/PlantInstance/plantPlacementTypes';
import { clusterBedHoles } from './holeClusters';

const MIN_HOLE_MARK_RADIUS_CM = 6;

export function holeMarkRadius(vitalRadius: number): number {
  return Math.max(vitalRadius, MIN_HOLE_MARK_RADIUS_CM);
}

export interface HoleMark {
  readonly id: string;
  readonly holeId: string;
  readonly bedId: string;
  readonly plantId: string;
  readonly seedLotId?: string;
  readonly position: Coordinates;
  readonly count: number;
  readonly crops: readonly CropPlacementItem[];
}

export interface GroupHoleMarksResult {
  readonly marks: readonly HoleMark[];
  readonly loose: readonly CropPlacementItem[];
}

export function groupHoleMarks(
  crops: readonly CropPlacementItem[]
): GroupHoleMarksResult {
  const loose: CropPlacementItem[] = [];
  const holeCrops: CropPlacementItem[] = [];

  for (const crop of crops) {
    if (crop.holeId) {
      holeCrops.push(crop);
    } else {
      loose.push(crop);
    }
  }

  const clusters = clusterBedHoles(holeCrops);
  const marks: HoleMark[] = clusters.map((cluster) => ({
    id: cluster.id,
    holeId: cluster.holeId,
    bedId: cluster.bedId,
    plantId: cluster.plantId,
    seedLotId: cluster.seedLotId,
    position: cluster.centroid,
    count: cluster.count,
    crops: cluster.crops
  }));

  return { marks, loose };
}
