import { occupiesSamePosition } from '../../../../shared/utils/bedPlantingRules';
import {
  isLocalDiscInBed,
  isLocalPointInBed
} from '../../../../shared/utils/bedShape/bedShapeGeometry';
import { spiralCandidates } from '../../../../shared/utils/bedDuplication/spiralCandidates';
import { placeHoleSeeds } from '../../../../shared/utils/sowingHole/holeLayout';
import { HOLE_MARK_RADIUS_CM } from '../../../../shared/utils/sowingHole/holeMarks';
import { todayCalendarDate } from '../../../../shared/utils/todayCalendarDate';
import type { Coordinates } from '../../../../types/PlantInstance/PlantInstance';
import type {
  CropPlacementItem,
  LayoutCreateInput,
  PlantingBed
} from '../../../../types/PlantInstance/plantPlacementTypes';

const SPIRAL_STEP_CM = 1;
const MARK_GAP_CM = 1;
const MAX_SPIRAL_RINGS = 24;
const MARK_DIAMETER_CM = 2 * HOLE_MARK_RADIUS_CM;

function computeGroupCentroid(
  crops: readonly CropPlacementItem[]
): Coordinates {
  let sumX = 0;
  let sumY = 0;
  for (const crop of crops) {
    sumX += crop.position.x;
    sumY += crop.position.y;
  }
  return {
    x: sumX / crops.length,
    y: sumY / crops.length
  };
}

function groupCropsByHole(
  crops: readonly CropPlacementItem[]
): Map<string, CropPlacementItem[]> {
  const holes = new Map<string, CropPlacementItem[]>();
  for (const crop of crops) {
    if (crop.holeId) {
      const list = holes.get(crop.holeId) ?? [];
      list.push(crop);
      holes.set(crop.holeId, list);
    }
  }
  return holes;
}

function findHoleDuplicatePositions(
  centroid: Coordinates,
  count: number,
  bed: PlantingBed,
  isFree: (p: Coordinates) => boolean,
  step: number,
  isClear: (center: Coordinates) => boolean = () => true
): readonly Coordinates[] | null {
  for (const { dx, dy } of spiralCandidates(step, MAX_SPIRAL_RINGS)) {
    const candidateCenter = {
      x: centroid.x + dx,
      y: centroid.y + dy
    };
    if (
      !isLocalDiscInBed(bed, candidateCenter, HOLE_MARK_RADIUS_CM) ||
      !isClear(candidateCenter)
    ) {
      continue;
    }
    const candidatePositions = placeHoleSeeds(candidateCenter, count, isFree);
    if (candidatePositions) {
      return candidatePositions;
    }
  }
  return null;
}

function copiedSeed(
  seed: CropPlacementItem,
  deletedLotIds: ReadonlySet<string> | undefined
) {
  const { plantId, commonName, scientificName, vitalRadius } = seed;
  const { seedLotId, variety } = seed;
  return {
    plantId,
    commonName,
    scientificName,
    vitalRadius,
    ...(seedLotId && !deletedLotIds?.has(seedLotId) && { seedLotId }),
    ...(variety && { variety })
  };
}

export function computeHoleDuplicates(
  cropsToDuplicate: readonly CropPlacementItem[],
  bed: PlantingBed,
  existingCrops: readonly CropPlacementItem[] = [],
  deletedLotIds?: ReadonlySet<string>
): readonly LayoutCreateInput[] {
  const holes = groupCropsByHole(cropsToDuplicate);

  const allPositions: Coordinates[] = [
    ...existingCrops.map((c) => c.position),
    ...cropsToDuplicate.map((c) => c.position)
  ];

  const isFree = (p: Coordinates): boolean => {
    if (!isLocalPointInBed(bed, p)) return false;
    return !allPositions.some((pos) => occupiesSamePosition(pos, p));
  };

  const placements: LayoutCreateInput[] = [];
  const today = todayCalendarDate();

  for (const holeCrops of holes.values()) {
    const centroid = computeGroupCentroid(holeCrops);
    const isClearOfMarks = (center: Coordinates): boolean =>
      allPositions.every(
        (pos) =>
          Math.hypot(pos.x - center.x, pos.y - center.y) >= MARK_DIAMETER_CM
      );
    const placedPositions =
      findHoleDuplicatePositions(
        centroid,
        holeCrops.length,
        bed,
        isFree,
        MARK_DIAMETER_CM + MARK_GAP_CM,
        isClearOfMarks
      ) ??
      findHoleDuplicatePositions(
        centroid,
        holeCrops.length,
        bed,
        isFree,
        SPIRAL_STEP_CM
      );

    if (!placedPositions) {
      continue;
    }

    const newHoleId = crypto.randomUUID();
    for (const [index, position] of placedPositions.entries()) {
      allPositions.push(position);
      placements.push({
        ...copiedSeed(holeCrops[index], deletedLotIds),
        bedId: bed.id,
        position,
        sownAt: today,
        holeId: newHoleId
      });
    }
  }

  return placements;
}
