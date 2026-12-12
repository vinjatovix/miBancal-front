import type { I18nKey } from '../../../../i18n/core/types';
import {
  batchPlacePlantInstances,
  batchRemovePlantInstances,
  batchUpdatePlantInstances
} from '../../../../services/plantInstances.service';
import { sendPlantInstanceBatch } from '../../../../services/plantInstanceBatch';
import {
  occupiesSamePosition,
  plantingRulesFor
} from '../../../../shared/utils/bedPlantingRules';
import { isLocalPointInBed } from '../../../../shared/utils/bedShape/bedShapeGeometry';
import type { ShapedBedSize } from '../../../../shared/utils/bedShape/bedShapeTypes';
import { spaceOccupyingCrops } from '../../../../shared/utils/cropSpaceOccupancy';
import { runInSeries } from '../../../../shared/utils/runInSeries';
import { todayCalendarDate } from '../../../../shared/utils/todayCalendarDate';
import {
  evaluateCollision,
  evaluatePerimeter
} from '../../../../components/beds/visualizer/utils/spatialCollisions';
import type { BedType } from '../../../../types/Bed/Bed';
import type {
  Coordinates,
  CropGrowthStatus
} from '../../../../types/PlantInstance/PlantInstance';
import type { CropPlacementItem } from '../../../../types/PlantInstance/plantPlacementTypes';
import {
  isCropRetirement,
  type CropRemovalItem
} from './layoutPlantingDraftRemovals';

export interface BatchCreateCropItem {
  readonly id: string;
  readonly plantId: string;
  readonly position: Coordinates;
  readonly growthStatus: CropGrowthStatus;
}

export interface BatchCropUpdateInput {
  readonly id: string;
  readonly version?: number;
  readonly position?: Coordinates;
  readonly growthStatus?: CropGrowthStatus;
}

export interface LayoutCreateInput {
  readonly bedId: string;
  readonly plantId: string;
  readonly commonName: string;
  readonly scientificName?: string;
  readonly vitalRadius: number;
  readonly position: Coordinates;
}

export interface PlantingBed extends ShapedBedSize {
  readonly bedType?: BedType;
}

export interface StoredPlacementEvaluation {
  readonly hasCollision: boolean;
  readonly isOutOfBounds: boolean;
  readonly isSamePosition?: boolean;
}

interface SpatialObstacle {
  readonly x: number;
  readonly y: number;
  readonly vitalRadius: number;
}

type ObstacleTest = (
  position: Coordinates,
  vitalRadius: number,
  obstacle: SpatialObstacle
) => boolean;

const collidesWithSpacing: ObstacleTest = (position, vitalRadius, obstacle) =>
  evaluateCollision({ x: position.x, y: position.y, vitalRadius }, obstacle);

const sharesPosition: ObstacleTest = (position, _, obstacle) =>
  occupiesSamePosition(position, obstacle);

function obstacleTestFor(bed: PlantingBed): ObstacleTest {
  return plantingRulesFor(bed.bedType).enforcesSpacing
    ? collidesWithSpacing
    : sharesPosition;
}

function toObstacle(crop: CropPlacementItem): SpatialObstacle {
  return {
    x: crop.position.x,
    y: crop.position.y,
    vitalRadius: crop.vitalRadius
  };
}

export function collisionAnnouncementKey(
  evaluation: StoredPlacementEvaluation
): I18nKey {
  return evaluation.isSamePosition
    ? 'bed.placement.same_position'
    : 'bed.placement.announce_collision';
}

export function evaluateStoredPlacement(
  bed: PlantingBed,
  stored: Coordinates,
  vitalRadius: number,
  crops: readonly CropPlacementItem[],
  ignoreCropId?: string
): StoredPlacementEvaluation {
  const perimeter = evaluatePerimeter(
    { id: '__candidate__', x: stored.x, y: stored.y, vitalRadius },
    bed
  );
  const collides = obstacleTestFor(bed);
  const hasCollision = spaceOccupyingCrops(crops).some(
    (crop) =>
      crop.id !== ignoreCropId &&
      collides(stored, vitalRadius, toObstacle(crop))
  );
  return {
    hasCollision,
    isOutOfBounds: !perimeter.isCenterInside,
    isSamePosition:
      hasCollision && !plantingRulesFor(bed.bedType).enforcesSpacing
  };
}

export async function batchCreateCrops(
  bedId: string,
  items: readonly BatchCreateCropItem[]
): Promise<void> {
  if (items.length === 0) {
    return;
  }
  await batchPlacePlantInstances({
    bedId,
    items: items.map((item) => ({
      id: item.id,
      plantId: item.plantId,
      position: item.position,
      growthStatus: item.growthStatus,
      sownAt: todayCalendarDate()
    }))
  });
}

export async function batchRemoveCrops(
  items: readonly CropRemovalItem[]
): Promise<void> {
  if (items.length === 0) {
    return;
  }
  await batchRemovePlantInstances({
    items: items.map(({ crop, removal }) => ({
      id: crop.id,
      version: crop.version,
      reason: removal.reason,
      ...(isCropRetirement(removal) && { endedAt: removal.endedAt })
    }))
  });
}

export async function batchUpdateCrops(
  updates: readonly BatchCropUpdateInput[]
): Promise<void> {
  if (updates.length === 0) {
    return;
  }
  await batchUpdatePlantInstances({
    items: updates.map(({ id, version, position, growthStatus }) => ({
      id,
      version: version ?? 0,
      ...(position && { position }),
      ...(growthStatus && { growthStatus })
    }))
  });
}

export async function persistPerBed<T extends { readonly id: string }>(
  itemsByBed: ReadonlyMap<string, readonly T[]>,
  persist: (items: readonly T[], bedId: string) => Promise<void>,
  onPersisted: (items: readonly T[]) => void
): Promise<void> {
  await runInSeries(itemsByBed, ([bedId, items]) =>
    sendPlantInstanceBatch(items, (part) => persist(part, bedId), onPersisted)
  );
}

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
  existingCrops: readonly CropPlacementItem[] = []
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
    placements.push({
      bedId: crop.bedId,
      plantId: crop.plantId,
      commonName: crop.commonName,
      scientificName: crop.scientificName,
      vitalRadius: crop.vitalRadius,
      position
    });
  }

  return placements;
}
