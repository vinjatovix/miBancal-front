import { useQuery } from '@tanstack/react-query';

import type { LocationListRequest } from '../../../services/locationListQuery';
import { getLocationList } from '../../../services/locations.service';
import { useAuth } from '../../../shared/auth/useAuth';
import { locationKeys } from '../../../shared/reactQuery/locationKeys';
import { LOCATION_QUERY_DEFAULTS } from '../../../shared/reactQuery/queryDefaults';
import type { Location } from '../../../types/Location/Location';

const LOCATION_OPTIONS_REQUEST: LocationListRequest = {
  pagination: { page: 1, limit: 100 },
  sort: { field: 'name', direction: 'asc' }
};

const NO_LOCATIONS: readonly Location[] = [];

export function useLocationOptions(): readonly Location[] {
  const { user } = useAuth();
  const userId = user?.id ?? '';
  const { data } = useQuery({
    queryKey: locationKeys.list(userId, LOCATION_OPTIONS_REQUEST),
    queryFn: () => getLocationList(LOCATION_OPTIONS_REQUEST),
    enabled: Boolean(userId),
    ...LOCATION_QUERY_DEFAULTS
  });
  return data?.data ?? NO_LOCATIONS;
}
