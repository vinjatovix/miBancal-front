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
import { spaceOccupyingCrops } from '../../../../shared/utils/cropSpaceOccupancy';
import { runInSeries } from '../../../../shared/utils/runInSeries';
import {
  evaluateCollision,
  evaluatePerimeter
} from '../../../../components/beds/visualizer/utils/spatialCollisions';
import type {
  BoughtSeedling,
  BoughtSeedlingChange,
  Coordinates,
  CropGrowthStatus,
  PlantInstanceResponse
} from '../../../../types/PlantInstance/PlantInstance';
import type {
  CropPlacementItem,
  PlantingBed
} from '../../../../types/PlantInstance/plantPlacementTypes';
import { hasEndDay, type CropRemovalItem } from './layoutPlantingDraftRemovals';

export interface BatchCreateCropItem {
  readonly id: string;
  readonly plantId: string;
  readonly position: Coordinates;
  readonly growthStatus: CropGrowthStatus;
  readonly sownAt: string;
  readonly holeId?: string;
  readonly seedLotId?: string;
  readonly variety?: string;
  readonly notes?: string;
  readonly sownHere?: true;
  readonly boughtSeedling?: BoughtSeedling;
}

export interface BatchCropUpdateInput {
  readonly id: string;
  readonly version?: number;
  readonly position?: Coordinates;
  readonly growthStatus?: CropGrowthStatus;
  readonly sownAt?: string;
  readonly seedLotId?: string | null;
  readonly variety?: string | null;
  readonly notes?: string | null;
  readonly sownHere?: boolean;
  readonly boughtSeedling?: BoughtSeedlingChange | null;
}

export interface StoredPlacementEvaluation {
  readonly hasCollision: boolean;
  readonly isOutOfBounds: boolean;
  readonly isSamePosition?: boolean;
}

export interface SpatialObstacle {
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

export function obstacleTestFor(bed: PlantingBed): ObstacleTest {
  return plantingRulesFor(bed.bedType).enforcesSpacing
    ? collidesWithSpacing
    : sharesPosition;
}

export function toObstacle(crop: CropPlacementItem): SpatialObstacle {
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
): Promise<readonly PlantInstanceResponse[]> {
  if (items.length === 0) return [];
  const { data } = await batchPlacePlantInstances({
    bedId,
    items: items.map((item) => ({
      id: item.id,
      plantId: item.plantId,
      position: item.position,
      growthStatus: item.growthStatus,
      sownAt: item.sownAt,
      ...(item.holeId && { holeId: item.holeId }),
      ...(item.seedLotId && { seedLotId: item.seedLotId }),
      ...(item.variety && { variety: item.variety }),
      ...(item.notes && { notes: item.notes }),
      ...(item.sownHere && { sownHere: item.sownHere }),
      ...(item.boughtSeedling && { boughtSeedling: item.boughtSeedling })
    }))
  });
  return data;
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
      ...(hasEndDay(removal) && { endedAt: removal.endedAt })
    }))
  });
}

export async function batchUpdateCrops(
  updates: readonly BatchCropUpdateInput[]
): Promise<readonly PlantInstanceResponse[]> {
  if (updates.length === 0) return [];
  const { data } = await batchUpdatePlantInstances({
    items: updates.map((update) => ({
      id: update.id,
      version: update.version ?? 0,
      ...(update.position && { position: update.position }),
      ...(update.growthStatus && { growthStatus: update.growthStatus }),
      ...(update.sownAt && { sownAt: update.sownAt }),
      ...(update.seedLotId !== undefined && { seedLotId: update.seedLotId }),
      ...(update.variety !== undefined && { variety: update.variety }),
      ...(update.notes !== undefined && { notes: update.notes }),
      ...(update.sownHere !== undefined && { sownHere: update.sownHere }),
      ...(update.boughtSeedling !== undefined && {
        boughtSeedling: update.boughtSeedling
      })
    }))
  });
  return data;
}

export async function persistPerBed<T extends { readonly id: string }>(
  itemsByBed: ReadonlyMap<string, readonly T[]>,
  persist: (items: readonly T[], bedId: string) => Promise<unknown>,
  onPersisted: (items: readonly T[]) => void,
  groupKeyOf?: (item: T) => string | undefined
): Promise<void> {
  await runInSeries(itemsByBed, ([bedId, items]) =>
    sendPlantInstanceBatch(
      items,
      async (part) => {
        await persist(part, bedId);
      },
      onPersisted,
      groupKeyOf
    )
  );
}
