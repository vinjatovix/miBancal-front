import { useQueries, type UseQueryResult } from '@tanstack/react-query';
import { useCallback, useMemo } from 'react';

import { layoutCatalogKeys } from '../../../../shared/reactQuery/layoutCatalogKeys';
import { QUERY_DEFAULTS } from '../../../../shared/reactQuery/queryDefaults';
import { usePlantRoleScope } from '../../../../shared/reactQuery/usePlantRoleScope';
import { sortedUniqueIds } from '../../../../shared/utils/sortedUniqueIds';
import type { PlantLayoutInfo } from '../../../../types/Plants/PlantLayoutInfo';
import { plantLoader } from './layoutCatalogLoaders';
import {
  combineCatalogStatus,
  resolvedEntries,
  type LayoutCatalogStatus
} from './layoutCatalogQueries';

export interface LayoutPlantCatalog extends LayoutCatalogStatus {
  readonly plantsById: ReadonlyMap<string, PlantLayoutInfo | null>;
}

export function useLayoutPlantCatalog(
  plantIds: readonly string[]
): LayoutPlantCatalog {
  const scope = usePlantRoleScope();
  const ids = useMemo(() => sortedUniqueIds(plantIds), [plantIds]);

  const combine = useCallback(
    (
      results: UseQueryResult<PlantLayoutInfo | null>[]
    ): LayoutPlantCatalog => ({
      plantsById: resolvedEntries(ids, results),
      ...combineCatalogStatus(results)
    }),
    [ids]
  );

  return useQueries({
    queries: ids.map((id) => ({
      queryKey: layoutCatalogKeys.plant(id, scope),
      queryFn: () => plantLoader.load(id),
      retry: false,
      ...QUERY_DEFAULTS
    })),
    combine
  });
}
