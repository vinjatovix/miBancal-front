import { useQueries, type UseQueryResult } from '@tanstack/react-query';
import { useMemo } from 'react';

import type { ScopeMatchSubject } from '../../../../components/beds/associations/utils/botanicalScopeMatching';
import { resolveFamilyId } from '../../../../components/beds/visualizer/utils/resolveCrop';
import { uniqueById } from '../../../../services/batchRead';
import { layoutCatalogKeys } from '../../../../shared/reactQuery/layoutCatalogKeys';
import { LAYOUT_RELATION_QUERY_DEFAULTS } from '../../../../shared/reactQuery/queryDefaults';
import { usePlantRoleScope } from '../../../../shared/reactQuery/usePlantRoleScope';
import { sortedUniqueIds } from '../../../../shared/utils/sortedUniqueIds';
import type { PlantLayoutInfo } from '../../../../types/Plants/PlantLayoutInfo';
import type { PlantRelation } from '../../../../types/Plants/PlantRelation';
import { relationLoader } from './layoutCatalogLoaders';
import {
  combineCatalogStatus,
  type LayoutCatalogStatus
} from './layoutCatalogQueries';

export interface LayoutPlantRelations extends LayoutCatalogStatus {
  readonly relations: readonly PlantRelation[];
}

function toScopeMatchSubject(
  plantId: string,
  plant: PlantLayoutInfo | null | undefined
): ScopeMatchSubject {
  return {
    plantId,
    genus: plant?.identity.genus,
    familyId: resolveFamilyId(plant?.identity.family)
  };
}

function combineRelations(
  results: UseQueryResult<readonly PlantRelation[] | null>[]
): LayoutPlantRelations {
  return {
    relations: uniqueById(results.flatMap((result) => result.data ?? [])),
    ...combineCatalogStatus(results)
  };
}

export function useLayoutPlantRelations(
  plantIds: readonly string[],
  plantsById: ReadonlyMap<string, PlantLayoutInfo | null>
): LayoutPlantRelations {
  const scope = usePlantRoleScope();
  const ids = useMemo(() => sortedUniqueIds(plantIds), [plantIds]);

  return useQueries({
    queries: ids.map((id) => ({
      queryKey: layoutCatalogKeys.relations(id, scope),
      queryFn: () =>
        relationLoader.load(id, toScopeMatchSubject(id, plantsById.get(id))),
      enabled: plantsById.has(id),
      retry: false,
      ...LAYOUT_RELATION_QUERY_DEFAULTS
    })),
    combine: combineRelations
  });
}
