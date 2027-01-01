import {
  hashKey,
  type QueryCacheNotifyEvent,
  type QueryClient
} from '@tanstack/react-query';

import { locationKeys } from '../../../../shared/reactQuery/locationKeys';
import { refreshedDataReachesComponents } from './layoutBedInvalidation';

export const LAYOUT_RELOAD_LIMIT_MS = 15_000;

export const LAYOUT_RELOADS = {
  refreshed: 'refreshed',
  missing: 'missing'
} as const;

export type LayoutReload = (typeof LAYOUT_RELOADS)[keyof typeof LAYOUT_RELOADS];

function isRead(event: QueryCacheNotifyEvent): boolean {
  return (
    event.type === 'updated' &&
    event.action.type === 'success' &&
    !event.action.manual
  );
}

function isFailedRead(event: QueryCacheNotifyEvent): boolean {
  return event.type === 'updated' && event.action.type === 'error';
}

function subscribeToLayout(
  queryClient: QueryClient,
  locationId: string,
  onEvent: (event: QueryCacheNotifyEvent) => void
): () => void {
  const layoutHash = hashKey(locationKeys.layout(locationId));
  return queryClient.getQueryCache().subscribe((event) => {
    if (event.query.queryHash === layoutHash) onEvent(event);
  });
}

export function onLayoutRefreshed(
  queryClient: QueryClient,
  locationId: string,
  onRefreshed: () => void
): () => void {
  return subscribeToLayout(queryClient, locationId, (event) => {
    if (isRead(event)) onRefreshed();
  });
}

function isLayoutWatched(
  queryClient: QueryClient,
  locationId: string
): boolean {
  const query = queryClient
    .getQueryCache()
    .find({ queryKey: locationKeys.layout(locationId) });
  return (query?.getObserversCount() ?? 0) > 0;
}

function firstReloadOutcome(
  queryClient: QueryClient,
  locationId: string,
  startReload: () => Promise<unknown>
): Promise<LayoutReload> {
  return new Promise((resolve) => {
    const settle = (outcome: LayoutReload) => {
      clearTimeout(limit);
      unsubscribe();
      resolve(outcome);
    };
    const settleIfUnwatched = () => {
      if (!isLayoutWatched(queryClient, locationId))
        settle(LAYOUT_RELOADS.refreshed);
    };
    const limit = setTimeout(
      () => settle(LAYOUT_RELOADS.missing),
      LAYOUT_RELOAD_LIMIT_MS
    );
    const unsubscribe = subscribeToLayout(queryClient, locationId, (event) => {
      if (isRead(event)) settle(LAYOUT_RELOADS.refreshed);
      else if (isFailedRead(event)) settle(LAYOUT_RELOADS.missing);
      else if (event.type === 'observerRemoved') settleIfUnwatched();
    });
    startReload().catch(() => settle(LAYOUT_RELOADS.missing));
    settleIfUnwatched();
  });
}

export async function waitForLayoutReload(
  queryClient: QueryClient,
  locationId: string,
  startReload: () => Promise<unknown>
): Promise<LayoutReload> {
  const outcome = await firstReloadOutcome(
    queryClient,
    locationId,
    startReload
  );
  await refreshedDataReachesComponents();
  return outcome;
}
