import { skipToken, useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import { getPlantsByIds } from '../../../services/plants.service';
import { useAuth } from '../../../shared/auth/useAuth';
import { QUERY_DEFAULTS } from '../../../shared/reactQuery/queryDefaults';
import { seedLotKeys } from '../../../shared/reactQuery/seedLotKeys';
import type { PlantLayoutInfo } from '../../../types/Plants/PlantLayoutInfo';

export interface UseSeedLotPlantNamesReturn {
  readonly plantNames: ReadonlyMap<string, string>;
  readonly plants: ReadonlyMap<string, PlantLayoutInfo>;
  readonly isLoading: boolean;
  readonly isError: boolean;
  readonly getPlantName: (plantId: string) => string | undefined;
}

const EMPTY_NAMES: ReadonlyMap<string, string> = new Map();
const EMPTY_PLANTS: ReadonlyMap<string, PlantLayoutInfo> = new Map();

export function useSeedLotPlantNames(
  plantIds: readonly string[]
): UseSeedLotPlantNamesReturn {
  const { user } = useAuth();
  const userId = user?.id ?? '';

  const uniqueSortedIds = useMemo(
    () =>
      Array.from(new Set(plantIds))
        .filter(Boolean)
        .sort((a, b) => a.localeCompare(b)),
    [plantIds]
  );

  const query = useQuery({
    queryKey: [...seedLotKeys.all(userId), 'plant-names', uniqueSortedIds],
    queryFn:
      uniqueSortedIds.length > 0
        ? () => getPlantsByIds(uniqueSortedIds)
        : skipToken,
    enabled: Boolean(userId) && uniqueSortedIds.length > 0,
    ...QUERY_DEFAULTS
  });

  const plants = query.data ?? EMPTY_PLANTS;

  const plantNames = useMemo(() => {
    if (!query.data) return EMPTY_NAMES;
    const names = new Map<string, string>();
    for (const [id, plant] of query.data.entries()) {
      names.set(id, plant.identity.name.primary);
    }
    return names;
  }, [query.data]);

  const getPlantName = (plantId: string) => plantNames.get(plantId);

  return {
    plantNames,
    plants,
    isLoading: query.isLoading,
    isError: query.isError,
    getPlantName
  };
}
