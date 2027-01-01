import type {
  CreateSeedLot,
  SeedLot,
  SeedLotListPage,
  UpdateSeedLot
} from '../types/SeedLot/SeedLot';
import { apiFetch } from './api';
import { readAllPages } from './batchRead';
import {
  buildSeedLotListQuery,
  type SeedLotListRequest
} from './seedLotListQuery';

const SEED_LOTS_PATH = '/api/v1/seed-lots';
const SEED_LOTS_ALL_LIMIT = 100;

function seedLotPath(id: string): string {
  return `${SEED_LOTS_PATH}/${id}`;
}

export function seedLotEntityTag(lot: SeedLot): string {
  return `"${lot.version}"`;
}

export function getSeedLotPage(
  request: SeedLotListRequest
): Promise<SeedLotListPage> {
  return apiFetch(`${SEED_LOTS_PATH}?${buildSeedLotListQuery(request)}`);
}

export function getAllSeedLotsByPlant(
  plantId: string,
  locationId?: string
): Promise<readonly SeedLot[]> {
  return readAllPages((page) =>
    getSeedLotPage({
      plantId,
      locationId,
      page,
      limit: SEED_LOTS_ALL_LIMIT
    })
  );
}

export function getSeedLot(id: string): Promise<SeedLot> {
  return apiFetch(seedLotPath(id));
}

export function createSeedLot(input: CreateSeedLot): Promise<SeedLot> {
  return apiFetch(SEED_LOTS_PATH, {
    method: 'POST',
    body: JSON.stringify(input)
  });
}

export function updateSeedLot(
  lot: SeedLot,
  patch: UpdateSeedLot
): Promise<SeedLot> {
  return apiFetch(seedLotPath(lot.id), {
    method: 'PATCH',
    headers: { 'If-Match': seedLotEntityTag(lot) },
    body: JSON.stringify(patch)
  });
}

export async function deleteSeedLot(lot: SeedLot): Promise<void> {
  await apiFetch<void>(seedLotPath(lot.id), {
    method: 'DELETE',
    headers: { 'If-Match': seedLotEntityTag(lot) }
  });
}
