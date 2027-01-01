import type { Coordinates } from '../../../../types/PlantInstance/PlantInstance';
import type {
  CropRemovals,
  NewCrop
} from '../../../../types/PlantInstance/plantPlacementTypes';
import { isKnownGrowthStatus } from '../../../../shared/utils/cropGrowthStatus';
import {
  isSameValue,
  type CorrectedField,
  type LostCorrection
} from './layoutPlantingDraftCorrections';
import {
  isSamePosition,
  type MovedPositions
} from './layoutPlantingDraftMoves';
import {
  creationItemOf,
  type CropStatusChange,
  type PersistedChanges
} from './layoutPlantingDraftPayload';
import type { StatusChanges } from './layoutPlantingDraftStatus';
import type { BatchCreateCropItem } from './layoutPlantingOperations';

export interface PlantingChanges {
  readonly created: readonly NewCrop[];
  readonly moved: MovedPositions;
  readonly removals: CropRemovals;
  readonly statusChanges: StatusChanges;
}

export interface ServerCropState {
  readonly position?: Coordinates;
  readonly growthStatus: string;
}

export type SentCreations = ReadonlyMap<string, BatchCreateCropItem>;

export interface ReconciledPlanting {
  readonly kept: PlantingChanges;
  readonly lost: readonly LostCorrection[];
  readonly isAnyOverruled: boolean;
}

type ServerCrops = ReadonlyMap<string, ServerCropState>;

const FIELDS_ONLY_SENT_AT_CREATION = [
  'sownAt',
  'sownHere',
  'boughtSeedling',
  'seedLotId',
  'variety',
  'notes'
] as const satisfies readonly CorrectedField[];

function fieldsChangedSince(
  sent: BatchCreateCropItem,
  current: BatchCreateCropItem
): readonly CorrectedField[] {
  return FIELDS_ONLY_SENT_AT_CREATION.filter(
    (field) => !isSameValue(sent[field], current[field])
  );
}

function withoutEntries<T>(
  entries: ReadonlyMap<string, T>,
  isObsolete: (id: string, value: T) => boolean
): ReadonlyMap<string, T> {
  const kept = [...entries].filter(([id, value]) => !isObsolete(id, value));
  return kept.length === entries.size ? entries : new Map(kept);
}

function isAt(
  { position: saved }: ServerCropState,
  position: Coordinates
): boolean {
  return saved !== undefined && isSamePosition(saved, position);
}

function changesAfterSending(
  savedCrops: readonly NewCrop[],
  serverById: ServerCrops,
  sent: SentCreations
) {
  const moved = new Map<string, Coordinates>();
  const statusChanges = new Map<string, CropStatusChange>();
  const lost: LostCorrection[] = [];
  for (const crop of savedCrops) {
    const server = serverById.get(crop.id);
    if (!server) continue;
    const current = creationItemOf(crop);
    const sentItem = sent.get(crop.id);
    if (!sentItem || !isSamePosition(sentItem.position, current.position))
      moved.set(crop.id, current.position);
    if (
      isKnownGrowthStatus(server.growthStatus) &&
      sentItem?.growthStatus !== current.growthStatus
    )
      statusChanges.set(crop.id, {
        from: server.growthStatus,
        to: current.growthStatus
      });
    const fields = sentItem ? fieldsChangedSince(sentItem, current) : [];
    if (fields.length > 0) lost.push({ cropName: crop.commonName, fields });
  }
  return { moved, statusChanges, lost };
}

function isAnyChangeOverruled(
  { moved, removals, statusChanges }: PlantingChanges,
  serverById: ServerCrops
): boolean {
  const isOverruledMove = (id: string) =>
    !removals.has(id) && !serverById.has(id);
  const isOverruledStatus = (id: string, { from, to }: CropStatusChange) => {
    const status = serverById.get(id)?.growthStatus;
    return !removals.has(id) && status !== from && status !== to;
  };
  return (
    [...moved.keys()].some(isOverruledMove) ||
    [...statusChanges].some(([id, change]) => isOverruledStatus(id, change))
  );
}

export function reconcilePlantingDraft(
  changes: PlantingChanges,
  serverById: ServerCrops,
  sent: SentCreations
): ReconciledPlanting {
  const savedCrops = changes.created.filter(({ id }) => serverById.has(id));
  const later = changesAfterSending(savedCrops, serverById, sent);
  const withLater = <T>(
    pending: ReadonlyMap<string, T>,
    added: ReadonlyMap<string, T>
  ) => (added.size === 0 ? pending : new Map([...pending, ...added]));

  const isMissing = (id: string) => !serverById.has(id);

  const kept: PlantingChanges = {
    created:
      savedCrops.length === 0
        ? changes.created
        : changes.created.filter(({ id }) => !serverById.has(id)),
    moved: withoutEntries(
      withLater(changes.moved, later.moved),
      (id, position) => {
        const server = serverById.get(id);
        return !server || isAt(server, position);
      }
    ),
    removals: withoutEntries(changes.removals, isMissing),
    statusChanges: withoutEntries(
      withLater(changes.statusChanges, later.statusChanges),
      (id, { from, to }) => {
        const server = serverById.get(id);
        return server?.growthStatus !== from || from === to;
      }
    )
  };
  const isUnchanged =
    kept.created === changes.created &&
    kept.moved === changes.moved &&
    kept.removals === changes.removals &&
    kept.statusChanges === changes.statusChanges;
  return {
    kept: isUnchanged ? changes : kept,
    lost: later.lost,
    isAnyOverruled: isAnyChangeOverruled(changes, serverById)
  };
}

export function withoutPersisted(
  { created, moved, removals, statusChanges }: PlantingChanges,
  { resolvedIds }: Pick<PersistedChanges, 'resolvedIds'>
): PlantingChanges {
  const isPersisted = (id: string) => resolvedIds.has(id);
  return {
    created: created.filter(({ id }) => !isPersisted(id)),
    moved: withoutEntries(moved, isPersisted),
    removals: withoutEntries(removals, isPersisted),
    statusChanges: withoutEntries(statusChanges, isPersisted)
  };
}
