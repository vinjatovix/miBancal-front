import { omitKeys } from '../fixtures/omitKeys';
import type {
  BatchUpdatePlantInstanceItem,
  BoughtSeedling,
  PlantInstanceResponse
} from '../../src/types/PlantInstance/PlantInstance';

function keep<T>(next: T | null | undefined, current?: T): T | undefined {
  return next === undefined ? current : (next ?? undefined);
}

function patchedSeedling(
  current: BoughtSeedling | undefined,
  change: BatchUpdatePlantInstanceItem['boughtSeedling']
): BoughtSeedling | undefined {
  if (change === undefined) return current;
  if (change === null) return undefined;
  const plantedAt = change.plantedAt ?? current?.plantedAt;
  if (!plantedAt) throw new Error('A new seedling needs its planting day');
  const isEstimated = change.sownAtEstimated ?? current?.sownAtEstimated;
  const nursery = keep(change.nursery, current?.nursery);
  return {
    plantedAt,
    ...(isEstimated && { sownAtEstimated: true }),
    ...(nursery && { nursery })
  };
}

function isSownHere(
  current: true | undefined,
  { sownHere, boughtSeedling }: BatchUpdatePlantInstanceItem
): boolean {
  return sownHere ?? (boughtSeedling ? false : Boolean(current));
}

export function patchedCrop(
  saved: PlantInstanceResponse,
  item: BatchUpdatePlantInstanceItem
): PlantInstanceResponse {
  const { version, seedLotId, variety, notes, boughtSeedling, ...rest } =
    omitKeys(item, ['sownHere']);
  const next: PlantInstanceResponse = {
    ...omitKeys(saved, ['sownHere']),
    ...rest,
    ...(isSownHere(saved.sownHere, item) && { sownHere: true }),
    seedLotId: keep(seedLotId, saved.seedLotId),
    variety: keep(variety, saved.variety),
    notes: keep(notes, saved.notes),
    boughtSeedling: patchedSeedling(saved.boughtSeedling, boughtSeedling),
    version: version + 1
  };
  if (next.boughtSeedling && next.seedLotId) {
    throw new Error('A bought seedling cannot have a seed lot');
  }
  if (next.boughtSeedling && next.sownHere) {
    throw new Error('A bought seedling cannot be confirmed as sown here');
  }
  return next;
}
