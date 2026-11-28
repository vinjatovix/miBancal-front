import { useQuery } from '@tanstack/react-query';

import { getGardenInputList } from '../../../services/gardenInputs.service';
import type { GardenInputListRequest } from '../../../services/gardenInputListQuery';
import { gardenInputKeys } from '../../../shared/reactQuery/gardenInputKeys';
import { QUERY_DEFAULTS } from '../../../shared/reactQuery/queryDefaults';
import type { GardenInputCategory } from '../../../types/GardenInput/GardenInput';

export interface ActiveGardenInputOption {
  readonly id: string;
  readonly slug: string;
  readonly name: string;
  readonly category: GardenInputCategory;
}

const ACTIVE_GARDEN_INPUTS_REQUEST: GardenInputListRequest = {
  filters: { status: 'active' },
  pagination: { page: 1, limit: 100 },
  sort: { field: 'name', direction: 'asc' }
};

export function useActiveGardenInputs() {
  const query = useQuery({
    queryKey: gardenInputKeys.list(ACTIVE_GARDEN_INPUTS_REQUEST),
    queryFn: () => getGardenInputList(ACTIVE_GARDEN_INPUTS_REQUEST),
    select: (data): readonly ActiveGardenInputOption[] =>
      data.data.map((item) => ({
        id: item.id,
        slug: item.slug,
        name: item.name,
        category: item.category
      })),
    ...QUERY_DEFAULTS
  });

  return {
    options: query.data ?? [],
    isLoading: query.isLoading,
    isError: query.isError
  };
}
