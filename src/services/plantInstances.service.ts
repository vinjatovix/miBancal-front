import type {
  BatchPlacePlantInstancesRequest,
  BatchRemovePlantInstancesRequest,
  BatchUpdatePlantInstancesRequest,
  CropGrowthStatus,
  Coordinates,
  PaginatedPlantInstances,
  PlantInstanceResponse
} from '../types/PlantInstance/PlantInstance';
import { apiFetch, apiFetchWithMeta } from './api';
import { PAGINATION_LIMIT_MAX } from './listQuery';
import { buildPlantInstanceListQuery } from './plantInstanceListQuery';

const PLANT_INSTANCES_PATH = '/api/v1/plant-instances';
const PLANT_INSTANCES_BATCH_PATH = '/api/v1/plant-instances/batch';
const FIRST_PAGE = 1;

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
  bedId: string,
  page: number
): Promise<PaginatedPlantInstances> {
  const query = buildPlantInstanceListQuery({
    bedId,
    page,
    limit: PAGINATION_LIMIT_MAX,
    sort: 'asc'
  });
  return apiFetch<PaginatedPlantInstances>(`${PLANT_INSTANCES_PATH}?${query}`);
}

function pagesAfterFirst(totalPages: number): readonly number[] {
  return Array.from(
    { length: Math.max(totalPages - FIRST_PAGE, 0) },
    (_, index) => FIRST_PAGE + index + 1
  );
}

function uniqueById(
  instances: readonly PlantInstanceResponse[]
): readonly PlantInstanceResponse[] {
  const seen = new Set<string>();
  return instances.filter((instance) => {
    if (seen.has(instance.id)) return false;
    seen.add(instance.id);
    return true;
  });
}

export async function getAllPlantInstancesByBed(
  bedId: string
): Promise<PlantInstanceListResult> {
  const firstPage = await getPlantInstancePage(bedId, FIRST_PAGE);
  const otherPages = await Promise.all(
    pagesAfterFirst(firstPage.pagination.totalPages).map((page) =>
      getPlantInstancePage(bedId, page)
    )
  );
  return {
    data: uniqueById([firstPage, ...otherPages].flatMap((page) => page.data))
  };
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
  etag: string
): Promise<void> {
  await apiFetchWithMeta<void>(`${PLANT_INSTANCES_PATH}/${id}`, {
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
