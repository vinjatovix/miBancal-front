import type { QueryClient } from '@tanstack/react-query';

import type { PlantInstanceListResult } from '../../../../../services/plantInstances.service';
import { plantInstanceKeys } from '../../../../../shared/reactQuery/plantInstanceKeys';
import type { PlantInstanceResponse } from '../../../../../types/PlantInstance/PlantInstance';

export function cacheUpdatedCrops(
  queryClient: QueryClient,
  userId: string,
  updated: readonly PlantInstanceResponse[]
): void {
  const updatedById = new Map(updated.map((crop) => [crop.id, crop]));
  for (const bedId of new Set(updated.map((crop) => crop.bedId))) {
    queryClient.setQueryData<PlantInstanceListResult>(
      plantInstanceKeys.byBeds(userId, [bedId]),
      (cached) =>
        cached && {
          ...cached,
          data: cached.data.map((crop) => updatedById.get(crop.id) ?? crop)
        }
    );
  }
}
