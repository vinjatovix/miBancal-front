import { queryOptions } from '@tanstack/react-query';

import {
  getAllPlantInstancesByBeds,
  type PlantInstanceListResult
} from '../../../../../services/plantInstances.service';
import { plantInstanceKeys } from '../../../../../shared/reactQuery/plantInstanceKeys';
import { LOCATION_QUERY_DEFAULTS } from '../../../../../shared/reactQuery/queryDefaults';
import { createBatchLoader } from '../../../../../shared/utils/batchLoader';
import type { PlantInstanceResponse } from '../../../../../types/PlantInstance/PlantInstance';

const NO_INSTANCES: readonly PlantInstanceResponse[] = [];

const bedCropsLoader = createBatchLoader<void, PlantInstanceListResult>(
  async (beds) => {
    const bedIds = [...beds.keys()];
    const { data } = await getAllPlantInstancesByBeds(bedIds);
    return new Map(
      bedIds.map((bedId) => [
        bedId,
        { data: data.filter((instance) => instance.bedId === bedId) }
      ])
    );
  }
);

export async function loadBedCrops(
  bedId: string
): Promise<PlantInstanceListResult> {
  return (await bedCropsLoader.load(bedId)) ?? { data: NO_INSTANCES };
}

export function bedCropsQuery(userId: string, bedId: string) {
  return queryOptions({
    queryKey: plantInstanceKeys.byBeds(userId, [bedId]),
    queryFn: () => loadBedCrops(bedId),
    enabled: Boolean(userId),
    ...LOCATION_QUERY_DEFAULTS
  });
}
