import {
  useMutation,
  useQueryClient,
  type QueryClient
} from '@tanstack/react-query';
import { useCallback } from 'react';

import {
  deleteCultivationLogEntry,
  getCultivationLogEntry,
  recordCultivationLogEntry
} from '../../../services/cultivationLog.service';
import { useAuth } from '../../../shared/auth/useAuth';
import { bedKeys } from '../../../shared/reactQuery/bedKeys';
import { cultivationLogKeys } from '../../../shared/reactQuery/cultivationLogKeys';
import { plantInstanceKeys } from '../../../shared/reactQuery/plantInstanceKeys';
import type { CultivationLogEntry } from '../../../types/CultivationLog/CultivationLogEntry';
import type { RecordCultivationLogEntryRequest } from '../../../types/CultivationLog/CultivationLogRequest';
import {
  withoutLogEntry,
  type CachedCultivationLog
} from '../utils/cultivationLogCache';
import {
  isConflictError,
  isNotFoundError,
  mapCultivationLogWriteError
} from '../utils/cultivationLogWriteErrors';
import { matchesRecordedEntry } from '../utils/matchesRecordedEntry';

export type RecordedCheck =
  | { readonly status: 'same'; readonly entry: CultivationLogEntry }
  | { readonly status: 'different' }
  | { readonly status: 'absent' }
  | { readonly status: 'unknown' };

export type RecordOutcome =
  | { readonly status: 'saved'; readonly entry: CultivationLogEntry }
  | { readonly status: 'recordedWithOtherData' }
  | { readonly status: 'idTaken' }
  | { readonly status: 'unverified' };

export type RemoveOutcome = 'deleted' | 'alreadyGone';

export interface CultivationLogMutations {
  readonly record: (
    request: RecordCultivationLogEntryRequest
  ) => Promise<RecordOutcome>;
  readonly verify: (
    request: RecordCultivationLogEntryRequest
  ) => Promise<RecordedCheck>;
  readonly remove: (entryId: string) => Promise<RemoveOutcome>;
  readonly refreshLists: () => Promise<void>;
}

async function checkRecordedEntry(
  request: RecordCultivationLogEntryRequest
): Promise<RecordedCheck> {
  try {
    const entry = await getCultivationLogEntry(request.id);
    return matchesRecordedEntry(request, entry)
      ? { status: 'same', entry }
      : { status: 'different' };
  } catch (error) {
    return { status: isNotFoundError(error) ? 'absent' : 'unknown' };
  }
}

function outcomeOfConflict(check: RecordedCheck): RecordOutcome {
  switch (check.status) {
    case 'same':
      return { status: 'saved', entry: check.entry };
    case 'different':
      return { status: 'recordedWithOtherData' };
    case 'absent':
      return { status: 'idTaken' };
    default:
      return { status: 'unverified' };
  }
}

async function recordOrCheck(
  request: RecordCultivationLogEntryRequest
): Promise<RecordOutcome> {
  try {
    return { status: 'saved', entry: await recordCultivationLogEntry(request) };
  } catch (error) {
    if (!isConflictError(error)) throw error;
    return outcomeOfConflict(await checkRecordedEntry(request));
  }
}

async function deleteOrForget(entryId: string): Promise<RemoveOutcome> {
  try {
    await deleteCultivationLogEntry(entryId);
    return 'deleted';
  } catch (error) {
    if (isNotFoundError(error)) return 'alreadyGone';
    throw error;
  }
}

function refreshGarden(queryClient: QueryClient, userId: string) {
  return Promise.all([
    queryClient.invalidateQueries({
      queryKey: bedKeys.withCrops(userId),
      exact: true
    }),
    queryClient.invalidateQueries({
      queryKey: plantInstanceKeys.lists(userId)
    })
  ]);
}

export function useCultivationLogMutations(): CultivationLogMutations {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const userId = user?.id ?? '';

  const refreshLists = useCallback(
    () =>
      queryClient.invalidateQueries({
        queryKey: cultivationLogKeys.lists(userId)
      }),
    [queryClient, userId]
  );

  const refreshAfterFailure = useCallback(
    async (error: unknown, request: RecordCultivationLogEntryRequest) => {
      const { kind } = mapCultivationLogWriteError(error, request.scope);
      if (kind === 'unconfirmed') await refreshLists();
      if (kind === 'missing') await refreshGarden(queryClient, userId);
    },
    [queryClient, userId, refreshLists]
  );

  const { mutateAsync: record } = useMutation({
    mutationFn: recordOrCheck,
    onSuccess: refreshLists,
    onError: refreshAfterFailure
  });

  const verify = useCallback(
    async (request: RecordCultivationLogEntryRequest) => {
      const check = await checkRecordedEntry(request);
      if (check.status === 'same' || check.status === 'different') {
        await refreshLists();
      }
      return check;
    },
    [refreshLists]
  );

  const forgetEntry = useCallback(
    (entryId: string) => {
      queryClient.setQueriesData<CachedCultivationLog>(
        { queryKey: cultivationLogKeys.lists(userId) },
        (cached) => withoutLogEntry(cached, entryId)
      );
      return refreshLists();
    },
    [queryClient, userId, refreshLists]
  );

  const { mutateAsync: remove } = useMutation({
    mutationFn: deleteOrForget,
    onSuccess: (_outcome, entryId) => forgetEntry(entryId)
  });

  return { record, verify, remove, refreshLists };
}
