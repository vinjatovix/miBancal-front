import { plantingRulesFor } from '../../../../shared/utils/bedPlantingRules';
import { isLocalPointInBed } from '../../../../shared/utils/bedShape/bedShapeGeometry';
import { spaceOccupyingCrops } from '../../../../shared/utils/cropSpaceOccupancy';
import { todayCalendarDate } from '../../../../shared/utils/todayCalendarDate';
import type { Coordinates } from '../../../../types/PlantInstance/PlantInstance';
import type {
  CropPlacementItem,
  LayoutCreateInput,
  PlantingBed
} from '../../../../types/PlantInstance/plantPlacementTypes';
import {
  obstacleTestFor,
  toObstacle,
  type SpatialObstacle
} from './layoutPlantingOperations';

const DUPLICATE_MARGIN_CM = 1;

const MAX_DUPLICATE_PLACEMENT_RINGS = 24;

const DUPLICATE_SEARCH_DIRECTIONS: readonly Coordinates[] = [
  { x: 1, y: 1 },
  { x: 1, y: 0 },
  { x: 0, y: 1 },
  { x: -1, y: 1 },
  { x: 1, y: -1 },
  { x: -1, y: 0 },
  { x: 0, y: -1 },
  { x: -1, y: -1 }
];

function duplicateStep(bed: PlantingBed, vitalRadius: number): number {
  return plantingRulesFor(bed.bedType).enforcesSpacing
    ? 2 * vitalRadius + DUPLICATE_MARGIN_CM
    : DUPLICATE_MARGIN_CM;
}

function findFreeDuplicatePosition(
  origin: Coordinates,
  vitalRadius: number,
  bed: PlantingBed,
  obstacles: readonly SpatialObstacle[]
): Coordinates | null {
  const step = duplicateStep(bed, vitalRadius);
  const collides = obstacleTestFor(bed);
  for (let ring = 1; ring <= MAX_DUPLICATE_PLACEMENT_RINGS; ring += 1) {
    for (const direction of DUPLICATE_SEARCH_DIRECTIONS) {
      const candidate = {
        x: origin.x + direction.x * step * ring,
        y: origin.y + direction.y * step * ring
      };
      if (!isLocalPointInBed(bed, candidate)) {
        continue;
      }
      if (
        obstacles.some((obstacle) => collides(candidate, vitalRadius, obstacle))
      ) {
        continue;
      }
      return candidate;
    }
  }
  return null;
}

export function computeDuplicatePlacements(
  cropsToDuplicate: readonly CropPlacementItem[],
  bed: PlantingBed,
  existingCrops: readonly CropPlacementItem[] = [],
  deletedLotIds?: ReadonlySet<string>
): readonly LayoutCreateInput[] {
  const obstaclesByBed = new Map<string, SpatialObstacle[]>();
  const seedObstacle = (bedId: string, obstacle: SpatialObstacle): void => {
    const list = obstaclesByBed.get(bedId) ?? [];
    list.push(obstacle);
    obstaclesByBed.set(bedId, list);
  };

  for (const crop of [
    ...spaceOccupyingCrops(existingCrops),
    ...cropsToDuplicate
  ]) {
    seedObstacle(crop.bedId, toObstacle(crop));
  }

  const placements: LayoutCreateInput[] = [];
  const today = todayCalendarDate();

  for (const crop of cropsToDuplicate) {
    const obstacles = obstaclesByBed.get(crop.bedId) ?? [];
    const position = findFreeDuplicatePosition(
      crop.position,
      crop.vitalRadius,
      bed,
      obstacles
    );
    if (!position) {
      continue;
    }
    obstacles.push({
      x: position.x,
      y: position.y,
      vitalRadius: crop.vitalRadius
    });
    const isLotDeleted = crop.seedLotId && deletedLotIds?.has(crop.seedLotId);
    const effectiveSeedLotId = isLotDeleted ? undefined : crop.seedLotId;

    placements.push({
      bedId: crop.bedId,
      plantId: crop.plantId,
      commonName: crop.commonName,
      scientificName: crop.scientificName,
      vitalRadius: crop.vitalRadius,
      position,
      sownAt: today,
      ...(effectiveSeedLotId ? { seedLotId: effectiveSeedLotId } : {}),
      ...(crop.variety && { variety: crop.variety })
    });
  }

  return placements;
}
