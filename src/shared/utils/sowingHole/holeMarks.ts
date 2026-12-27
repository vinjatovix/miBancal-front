import type { Coordinates } from '../../../types/PlantInstance/PlantInstance';
import type { CropPlacementItem } from '../../../types/PlantInstance/plantPlacementTypes';
import { spaceOccupyingCrops } from '../cropSpaceOccupancy';
import { clusterBedHoles } from './holeClusters';

export const HOLE_MARK_RADIUS_CM = 1.5;
export const HOLE_MARK_COUNT_FONT_CM = 1.6;
export const HOLE_COUNT_MIN_PX = 8;
export const HOLE_HIT_MIN_PX = 24;

function isMeasurableScale(pxPerCm: number): boolean {
  return Number.isFinite(pxPerCm) && pxPerCm > 0;
}

export function isHoleCountVisible(pxPerCm: number): boolean {
  return (
    isMeasurableScale(pxPerCm) &&
    HOLE_MARK_COUNT_FONT_CM * pxPerCm >= HOLE_COUNT_MIN_PX
  );
}

export function holeHitRadiusCm(pxPerCm: number): number {
  if (!isMeasurableScale(pxPerCm)) return HOLE_MARK_RADIUS_CM;
  return Math.max(HOLE_MARK_RADIUS_CM, HOLE_HIT_MIN_PX / 2 / pxPerCm);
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

export function isOnCropMark(
  point: Coordinates,
  crops: readonly CropPlacementItem[]
): boolean {
  const { marks, loose } = groupHoleMarks(spaceOccupyingCrops(crops));
  return [...marks, ...loose].some(
    ({ position }) =>
      Math.hypot(position.x - point.x, position.y - point.y) <=
      HOLE_MARK_RADIUS_CM
  );
}
