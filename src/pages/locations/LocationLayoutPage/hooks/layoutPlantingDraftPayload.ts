import type {
  BoughtSeedling,
  BoughtSeedlingChange,
  Coordinates,
  CropGrowthStatus
} from '../../../../types/PlantInstance/PlantInstance';
import type {
  CropRemovals,
  NewCrop,
  UnplacedCrop
} from '../../../../types/PlantInstance/plantPlacementTypes';
import { isKnownGrowthStatus } from '../../../../shared/utils/cropGrowthStatus';
import type {
  BatchCreateCropItem,
  BatchCropUpdateInput
} from './layoutPlantingOperations';
import type {
  CropCorrection,
  CropCorrections
} from './layoutPlantingDraftCorrections';
import type { CropRemovalItem } from './layoutPlantingDraftRemovals';

export interface PersistedChanges {
  readonly resolvedIds: ReadonlySet<string>;
  readonly correctedIds: ReadonlySet<string>;
}

export interface CropStatusChange {
  readonly from: CropGrowthStatus;
  readonly to: CropGrowthStatus;
}

export interface SavePayload {
  readonly affectedBedIds: ReadonlySet<string>;
  readonly creationsByBed: ReadonlyMap<string, readonly BatchCreateCropItem[]>;
  readonly retiredCorrectionsByBed: ReadonlyMap<
    string,
    readonly BatchCropUpdateInput[]
  >;
  readonly updatesByBed: ReadonlyMap<string, readonly BatchCropUpdateInput[]>;
  readonly removalsByBed: ReadonlyMap<string, readonly CropRemovalItem[]>;
}

const DEFAULT_CREATION_STATUS: CropGrowthStatus = 'planted';

function appendToBed<T>(
  itemsByBed: Map<string, T[]>,
  bedId: string,
  item: T
): void {
  const items = itemsByBed.get(bedId);
  if (items) items.push(item);
  else itemsByBed.set(bedId, [item]);
}

function isStatusChangeStillPending(
  change: CropStatusChange,
  server: UnplacedCrop | undefined
): boolean {
  return server?.growthStatus === change.from && change.to !== change.from;
}

export function deriveEffectiveStatusChanges(
  statusChanges: ReadonlyMap<string, CropStatusChange>,
  removals: CropRemovals,
  serverById: ReadonlyMap<string, UnplacedCrop>
): ReadonlyMap<string, CropGrowthStatus> {
  const effective = new Map<string, CropGrowthStatus>();
  for (const [id, change] of statusChanges) {
    if (removals.has(id)) continue;
    if (isStatusChangeStillPending(change, serverById.get(id))) {
      effective.set(id, change.to);
    }
  }
  return effective;
}

function sowingDataOf({
  sownHere,
  holeId,
  seedLotId
}: NewCrop): Pick<BatchCreateCropItem, 'sownHere' | 'holeId' | 'seedLotId'> {
  return {
    ...(sownHere && { sownHere }),
    ...(holeId && { holeId }),
    ...(seedLotId && { seedLotId })
  };
}

export function creationItemOf(crop: NewCrop): BatchCreateCropItem {
  return {
    id: crop.id,
    plantId: crop.plantId,
    position: crop.position,
    growthStatus: isKnownGrowthStatus(crop.growthStatus)
      ? crop.growthStatus
      : DEFAULT_CREATION_STATUS,
    sownAt: crop.sownAt,
    ...(crop.boughtSeedling
      ? { boughtSeedling: crop.boughtSeedling }
      : sowingDataOf(crop)),
    ...(crop.variety && { variety: crop.variety }),
    ...(crop.notes && { notes: crop.notes })
  };
}

function groupCreations(
  created: readonly NewCrop[]
): Map<string, BatchCreateCropItem[]> {
  const creationsByBed = new Map<string, BatchCreateCropItem[]>();
  for (const crop of created) {
    appendToBed(creationsByBed, crop.bedId, creationItemOf(crop));
  }
  return creationsByBed;
}

function seedlingChange(
  base: BoughtSeedling | null | undefined,
  next: BoughtSeedling | null
): BoughtSeedlingChange | null {
  if (!next || !base) return next;
  const isEstimated = Boolean(next.sownAtEstimated);
  return {
    ...(next.plantedAt !== base.plantedAt && { plantedAt: next.plantedAt }),
    ...(isEstimated !== Boolean(base.sownAtEstimated) && {
      sownAtEstimated: isEstimated
    }),
    ...(next.nursery !== base.nursery && { nursery: next.nursery ?? null })
  };
}

function correctionUpdate(
  crop: UnplacedCrop,
  correction: CropCorrection | undefined
): BatchCropUpdateInput {
  if (!correction) return { id: crop.id, version: crop.version };
  const { boughtSeedling, sownHere, ...changes } = correction.changes;
  return {
    id: crop.id,
    version: Math.min(crop.version, correction.version),
    ...changes,
    ...(sownHere !== undefined && !boughtSeedling && { sownHere }),
    ...(boughtSeedling !== undefined && {
      boughtSeedling: seedlingChange(
        correction.base.boughtSeedling,
        boughtSeedling
      )
    })
  };
}

function groupRetiredCorrections(
  corrections: CropCorrections,
  removals: CropRemovals,
  serverById: ReadonlyMap<string, UnplacedCrop>
): Map<string, BatchCropUpdateInput[]> {
  const correctionsByBed = new Map<string, BatchCropUpdateInput[]>();
  for (const [id, correction] of corrections) {
    const crop = serverById.get(id);
    if (!crop || !removals.has(id)) continue;
    appendToBed(
      correctionsByBed,
      crop.bedId,
      correctionUpdate(crop, correction)
    );
  }
  return correctionsByBed;
}

function groupUpdates(
  moved: ReadonlyMap<string, Coordinates>,
  statusChanges: ReadonlyMap<string, CropGrowthStatus>,
  corrections: CropCorrections,
  removals: CropRemovals,
  serverById: ReadonlyMap<string, UnplacedCrop>
): Map<string, BatchCropUpdateInput[]> {
  const updatesByBed = new Map<string, BatchCropUpdateInput[]>();
  const updatedIds = new Set([
    ...moved.keys(),
    ...statusChanges.keys(),
    ...corrections.keys()
  ]);
  for (const id of updatedIds) {
    const crop = serverById.get(id);
    if (!crop || removals.has(id)) continue;
    const position = moved.get(id);
    const growthStatus = statusChanges.get(id);
    appendToBed(updatesByBed, crop.bedId, {
      ...correctionUpdate(crop, corrections.get(id)),
      ...(position && { position }),
      ...(growthStatus && { growthStatus })
    });
  }
  return updatesByBed;
}

function groupRemovals(
  removals: CropRemovals,
  serverById: ReadonlyMap<string, UnplacedCrop>
): Map<string, CropRemovalItem[]> {
  const removalsByBed = new Map<string, CropRemovalItem[]>();
  for (const [id, removal] of removals) {
    const crop = serverById.get(id);
    if (crop) appendToBed(removalsByBed, crop.bedId, { id, crop, removal });
  }
  return removalsByBed;
}

export function hasChangesOutOfReach(
  changes: readonly ReadonlyMap<string, unknown>[],
  serverById: ReadonlyMap<string, UnplacedCrop>
): boolean {
  return changes.some((byId) =>
    [...byId.keys()].some((id) => !serverById.has(id))
  );
}

export function buildSavePayload(
  created: readonly NewCrop[],
  moved: ReadonlyMap<string, Coordinates>,
  removals: CropRemovals,
  effectiveStatusChanges: ReadonlyMap<string, CropGrowthStatus>,
  effectiveCorrections: CropCorrections,
  serverById: ReadonlyMap<string, UnplacedCrop>
): SavePayload {
  const creationsByBed = groupCreations(created);
  const updatesByBed = groupUpdates(
    moved,
    effectiveStatusChanges,
    effectiveCorrections,
    removals,
    serverById
  );
  const retiredCorrectionsByBed = groupRetiredCorrections(
    effectiveCorrections,
    removals,
    serverById
  );
  const removalsByBed = groupRemovals(removals, serverById);
  const affectedBedIds = new Set([
    ...creationsByBed.keys(),
    ...updatesByBed.keys(),
    ...removalsByBed.keys()
  ]);

  return {
    affectedBedIds,
    creationsByBed,
    retiredCorrectionsByBed,
    updatesByBed,
    removalsByBed
  };
}
