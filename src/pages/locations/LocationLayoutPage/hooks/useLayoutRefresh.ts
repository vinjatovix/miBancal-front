import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useMemo } from 'react';

import {
  getLocationLayout,
  type LocationLayoutWithMeta
} from '../../../../services/locations.service';
import { useAuth } from '../../../../shared/auth/useAuth';
import { bedKeys } from '../../../../shared/reactQuery/bedKeys';
import { locationKeys } from '../../../../shared/reactQuery/locationKeys';
import { refreshedDataReachesComponents } from './layoutBedInvalidation';
import { waitForLayoutReload, type LayoutReload } from './layoutReload';

export interface LayoutRefresh {
  readonly cached: () => LocationLayoutWithMeta | undefined;
  readonly invalidateRelated: () => Promise<unknown>;
  readonly reload: () => Promise<LocationLayoutWithMeta>;
  readonly waitForReload: () => Promise<LayoutReload>;
  readonly write: (saved: LocationLayoutWithMeta) => Promise<void>;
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
      queryClient.query({
        queryKey: layoutKey,
        queryFn: () => getLocationLayout(locationId)
      }),
    [queryClient, layoutKey, locationId]
  );

  const waitForReload = useCallback(
    () =>
      waitForLayoutReload(queryClient, locationId, () =>
        queryClient.invalidateQueries({ queryKey: layoutKey })
      ),
    [queryClient, layoutKey, locationId]
  );

  const write = useCallback(
    async (saved: LocationLayoutWithMeta) => {
      await queryClient.cancelQueries({ queryKey: layoutKey });
      queryClient.setQueryData<LocationLayoutWithMeta>(
        layoutKey,
        (current) => current && saved
      );
      await refreshedDataReachesComponents();
    },
    [queryClient, layoutKey]
  );

  return useMemo(
    () => ({ cached, invalidateRelated, reload, waitForReload, write }),
    [cached, invalidateRelated, reload, waitForReload, write]
  );
}
