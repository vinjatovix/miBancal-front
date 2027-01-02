import { skipToken, useQuery } from '@tanstack/react-query';
import { useCallback } from 'react';

import { getPlantSummariesByIds } from '../../../services/plants.service';
import { plantKeys } from '../../../shared/reactQuery/plantKeys';
import { QUERY_DEFAULTS } from '../../../shared/reactQuery/queryDefaults';
import { usePlantRoleScope } from '../../../shared/reactQuery/usePlantRoleScope';
import { sortedUniqueIds } from '../../../shared/utils/sortedUniqueIds';

export function useSpeciesNames(
  plantIds: readonly string[]
): (plantId: string) => string | undefined {
  const scope = usePlantRoleScope();
  const ids = sortedUniqueIds(plantIds);
  const { data: plants } = useQuery({
    queryKey: plantKeys.summariesByIds(ids, scope),
    queryFn: ids.length > 0 ? () => getPlantSummariesByIds(ids) : skipToken,
    ...QUERY_DEFAULTS
  });
  return useCallback(
    (plantId: string) => plants?.get(plantId)?.identity.name.primary,
    [plants]
  );
}
