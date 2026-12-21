import type {
  BatchPlacePlantInstancesRequest,
  BatchRemovePlantInstancesRequest,
  BatchUpdatePlantInstancesRequest,
  CropEndReason,
  CropGrowthStatus,
  Coordinates,
  PaginatedPlantInstances,
  PlantInstanceResponse,
  TransplantPlantInstancesRequest
} from '../types/PlantInstance/PlantInstance';
import { apiFetch, apiFetchWithMeta } from './api';
import { readAllInBatches } from './batchRead';
import { PAGINATION_LIMIT_MAX } from './listQuery';
import { buildPlantInstanceListQuery } from './plantInstanceListQuery';

const PLANT_INSTANCES_PATH = '/api/v1/plant-instances';
const PLANT_INSTANCES_BATCH_PATH = '/api/v1/plant-instances/batch';
const PLANT_INSTANCES_TRANSPLANT_PATH = '/api/v1/plant-instances/transplant';

export interface CreatePlantInstancePayload {
  readonly id: string;
  readonly bedId: string;
  readonly plantId: string;
  readonly position?: Coordinates;
  readonly growthStatus?: CropGrowthStatus;
  readonly sownAt: string;
  readonly variety?: string;
  readonly notes?: string;
}

export interface UpdatePlantInstancePayload {
  readonly position?: Coordinates;
  readonly growthStatus?: CropGrowthStatus;
  readonly variety?: string | null;
  readonly notes?: string | null;
}

export interface PlantInstanceWithMeta {
  readonly data: PlantInstanceResponse;
  readonly etag?: string;
}

export interface PlantInstanceListResult {
  readonly data: readonly PlantInstanceResponse[];
  readonly etag?: string;
}

export async function createPlantInstance(
  payload: CreatePlantInstancePayload
): Promise<PlantInstanceWithMeta> {
  const { data, etag } = await apiFetchWithMeta<PlantInstanceResponse>(
    PLANT_INSTANCES_PATH,
    {
      method: 'POST',
      body: JSON.stringify(payload)
    }
  );
  return { data, etag: etag ?? undefined };
}

function getPlantInstancePage(
  bedIds: readonly string[],
  page: number
): Promise<PaginatedPlantInstances> {
  const query = buildPlantInstanceListQuery({
    bedIds,
    page,
    limit: PAGINATION_LIMIT_MAX,
    sort: 'asc'
  });
  return apiFetch<PaginatedPlantInstances>(`${PLANT_INSTANCES_PATH}?${query}`);
}

export async function getAllPlantInstancesByBeds(
  bedIds: readonly string[]
): Promise<PlantInstanceListResult> {
  const data = await readAllInBatches(bedIds, getPlantInstancePage);
  return { data };
}

export async function getPlantInstance(
  id: string
): Promise<PlantInstanceWithMeta> {
  const { data, etag } = await apiFetchWithMeta<PlantInstanceResponse>(
    `${PLANT_INSTANCES_PATH}/${id}`
  );
  return { data, etag: etag ?? undefined };
}

export async function updatePlantInstance(
  id: string,
  payload: UpdatePlantInstancePayload,
  etag: string
): Promise<PlantInstanceWithMeta> {
  const { data, etag: nextEtag } =
    await apiFetchWithMeta<PlantInstanceResponse>(
      `${PLANT_INSTANCES_PATH}/${id}`,
      {
        method: 'PATCH',
        headers: { 'If-Match': etag },
        body: JSON.stringify(payload)
      }
    );
  return { data, etag: nextEtag ?? undefined };
}

export async function deletePlantInstance(
  id: string,
  etag: string,
  reason: CropEndReason
): Promise<void> {
  const query = new URLSearchParams({ reason });
  await apiFetchWithMeta<void>(`${PLANT_INSTANCES_PATH}/${id}?${query}`, {
    method: 'DELETE',
    headers: { 'If-Match': etag }
  });
}

export async function batchPlacePlantInstances(
  payload: BatchPlacePlantInstancesRequest
): Promise<PlantInstanceListResult> {
  const { data, etag } = await apiFetchWithMeta<PlantInstanceResponse[]>(
    PLANT_INSTANCES_BATCH_PATH,
    {
      method: 'POST',
      body: JSON.stringify(payload)
    }
  );
  return { data, etag: etag ?? undefined };
}

export async function transplantPlantInstances(
  request: TransplantPlantInstancesRequest
): Promise<readonly PlantInstanceResponse[]> {
  return apiFetch<PlantInstanceResponse[]>(PLANT_INSTANCES_TRANSPLANT_PATH, {
    method: 'POST',
    body: JSON.stringify(request)
  });
}

export async function batchUpdatePlantInstances(
  payload: BatchUpdatePlantInstancesRequest
): Promise<PlantInstanceListResult> {
  const { data, etag } = await apiFetchWithMeta<PlantInstanceResponse[]>(
    PLANT_INSTANCES_BATCH_PATH,
    {
      method: 'PATCH',
      body: JSON.stringify(payload)
    }
  );
  return { data, etag: etag ?? undefined };
}

export async function batchRemovePlantInstances(
  payload: BatchRemovePlantInstancesRequest
): Promise<void> {
  await apiFetchWithMeta<void>(PLANT_INSTANCES_BATCH_PATH, {
    method: 'DELETE',
    body: JSON.stringify(payload)
  });
}
