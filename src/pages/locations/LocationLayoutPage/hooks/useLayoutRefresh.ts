import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useMemo } from 'react';

import {
  getLocationLayout,
  type LocationLayoutWithMeta
} from '../../../../services/locations.service';
import { useAuth } from '../../../../shared/auth/useAuth';
import { bedKeys } from '../../../../shared/reactQuery/bedKeys';
import { locationKeys } from '../../../../shared/reactQuery/locationKeys';

export interface LayoutRefresh {
  readonly cached: () => LocationLayoutWithMeta | undefined;
  readonly invalidateRelated: () => Promise<unknown>;
  readonly reload: () => Promise<LocationLayoutWithMeta>;
  readonly write: (saved: LocationLayoutWithMeta) => void;
}

export function useLayoutRefresh(locationId: string): LayoutRefresh {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const userId = user?.id ?? '';
  const layoutKey = useMemo(
    () => locationKeys.layout(locationId),
    [locationId]
  );

  const cached = useCallback(
    () => queryClient.getQueryData<LocationLayoutWithMeta>(layoutKey),
    [queryClient, layoutKey]
  );

  const invalidateRelated = useCallback(
    () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: bedKeys.all(userId) }),
        queryClient.invalidateQueries({
          queryKey: locationKeys.anomalyOutlook(userId, locationId)
        })
      ]),
    [queryClient, userId, locationId]
  );

  const reload = useCallback(
    () =>
      queryClient.fetchQuery({
        queryKey: layoutKey,
        queryFn: () => getLocationLayout(locationId)
      }),
    [queryClient, layoutKey, locationId]
  );

  const write = useCallback(
    (saved: LocationLayoutWithMeta) =>
      queryClient.setQueryData(layoutKey, saved),
    [queryClient, layoutKey]
  );

  return useMemo(
    () => ({ cached, invalidateRelated, reload, write }),
    [cached, invalidateRelated, reload, write]
  );
}
