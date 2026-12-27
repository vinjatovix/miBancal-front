import {
  useQueryClient,
  type QueryKey,
  type UseQueryResult
} from '@tanstack/react-query';
import { useEffect, useEffectEvent } from 'react';
import { useLocation, type Location } from 'react-router-dom';

import { useReportedNavigate } from '../observability/useReportedNavigate';

interface PrimaryRecordAddress {
  readonly key: string;
  readonly path: string;
}

interface PrimaryRecordAddressOptions {
  readonly routeKey: string | undefined;
  readonly primary: PrimaryRecordAddress | undefined;
  readonly query: Pick<
    UseQueryResult,
    'data' | 'dataUpdatedAt' | 'status' | 'fetchStatus'
  >;
  readonly toQueryKey: (recordKey: string) => QueryKey;
  readonly isEditing: boolean;
}

export function usePrimaryRecordAddress({
  routeKey,
  primary,
  query,
  toQueryKey,
  isEditing
}: PrimaryRecordAddressOptions): void {
  const location = useLocation();
  const navigate = useReportedNavigate('primary-record-address');
  const queryClient = useQueryClient();

  const isUpToDate = query.status === 'success' && query.fetchStatus === 'idle';
  const mustReplace =
    primary !== undefined &&
    primary.key !== routeKey &&
    isUpToDate &&
    !isEditing;

  const copyToPrimaryKey = (recordKey: string) => {
    const queryKey = toQueryKey(recordKey);
    const storedAt = queryClient.getQueryState(queryKey)?.dataUpdatedAt ?? 0;
    if (storedAt > query.dataUpdatedAt) return;
    queryClient.setQueryData(queryKey, query.data, {
      updatedAt: query.dataUpdatedAt
    });
  };

  const replaceAddress = useEffectEvent(({ search, hash, state }: Location) => {
    if (!primary) return;
    copyToPrimaryKey(primary.key);
    navigate(
      { pathname: primary.path, search, hash },
      { replace: true, state, preventScrollReset: true }
    );
  });

  useEffect(() => {
    if (mustReplace) replaceAddress(location);
  }, [mustReplace, location]);
}
