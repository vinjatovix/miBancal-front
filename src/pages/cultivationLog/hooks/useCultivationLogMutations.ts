import {
  useMutation,
  useQueryClient,
  type QueryClient
} from '@tanstack/react-query';
import { useCallback } from 'react';

import {
  deleteCultivationLogEntry,
  getCultivationLogEntry,
  recordCultivationLogEntry,
  type LogDeletionChoice
} from '../../../services/cultivationLog.service';
import { useAuth } from '../../../shared/auth/useAuth';
import { ApiError } from '../../../shared/errors/ApiError';
import { bedKeys } from '../../../shared/reactQuery/bedKeys';
import { cultivationLogKeys } from '../../../shared/reactQuery/cultivationLogKeys';
import { locationKeys } from '../../../shared/reactQuery/locationKeys';
import { plantInstanceKeys } from '../../../shared/reactQuery/plantInstanceKeys';
import { reminderKeys } from '../../../shared/reactQuery/reminderKeys';
import type { CultivationLogEntry } from '../../../types/CultivationLog/CultivationLogEntry';
import type { RecordCultivationLogEntryRequest } from '../../../types/CultivationLog/CultivationLogRequest';
import { LOG_TYPES } from '../../../types/CultivationLog/cultivationLogValues';
import {
  withoutLogEntry,
  type CachedCultivationLog
} from '../utils/cultivationLogCache';
import {
  isConflictError,
  isNotFoundError,
  LOG_WRITE_FAILURE_KINDS,
  mapCultivationLogWriteError
} from '../utils/cultivationLogWriteErrors';
import type { LogEntryView } from '../utils/logEntryView';
import { matchesRecordedEntry } from '../utils/matchesRecordedEntry';

export const RECORDED_CHECK_STATUSES = {
  same: 'same',
  different: 'different',
  absent: 'absent',
  unknown: 'unknown'
} as const;

export type RecordedCheck =
  | {
      readonly status: typeof RECORDED_CHECK_STATUSES.same;
      readonly entry: CultivationLogEntry;
    }
  | { readonly status: typeof RECORDED_CHECK_STATUSES.different }
  | { readonly status: typeof RECORDED_CHECK_STATUSES.absent }
  | { readonly status: typeof RECORDED_CHECK_STATUSES.unknown };

export const RECORD_OUTCOME_STATUSES = {
  saved: 'saved',
  recordedWithOtherData: 'recordedWithOtherData',
  idTaken: 'idTaken',
  unverified: 'unverified'
} as const;

export type RecordOutcomeStatus =
  (typeof RECORD_OUTCOME_STATUSES)[keyof typeof RECORD_OUTCOME_STATUSES];

export type RecordOutcome =
  | {
      readonly status: typeof RECORD_OUTCOME_STATUSES.saved;
      readonly entry: CultivationLogEntry;
    }
  | { readonly status: typeof RECORD_OUTCOME_STATUSES.recordedWithOtherData }
  | { readonly status: typeof RECORD_OUTCOME_STATUSES.idTaken }
  | { readonly status: typeof RECORD_OUTCOME_STATUSES.unverified };

export const REMOVE_OUTCOMES = {
  deleted: 'deleted',
  alreadyGone: 'alreadyGone'
} as const;

export type RemoveOutcome =
  (typeof REMOVE_OUTCOMES)[keyof typeof REMOVE_OUTCOMES];

export type RemovedLogEntry = Pick<LogEntryView, 'id' | 'type'> &
  LogDeletionChoice;

export interface CultivationLogMutations {
  readonly record: (
    request: RecordCultivationLogEntryRequest
  ) => Promise<RecordOutcome>;
  readonly verify: (
    request: RecordCultivationLogEntryRequest
  ) => Promise<RecordedCheck>;
  readonly remove: (entry: RemovedLogEntry) => Promise<RemoveOutcome>;
  readonly refreshLists: () => Promise<void>;
}

async function checkRecordedEntry(
  request: RecordCultivationLogEntryRequest
): Promise<RecordedCheck> {
  try {
    const entry = await getCultivationLogEntry(request.id);
    return matchesRecordedEntry(request, entry)
      ? { status: RECORDED_CHECK_STATUSES.same, entry }
      : { status: RECORDED_CHECK_STATUSES.different };
  } catch (error) {
    return {
      status: isNotFoundError(error)
        ? RECORDED_CHECK_STATUSES.absent
        : RECORDED_CHECK_STATUSES.unknown
    };
  }
}

function outcomeOfConflict(check: RecordedCheck): RecordOutcome {
  switch (check.status) {
    case RECORDED_CHECK_STATUSES.same:
      return { status: RECORD_OUTCOME_STATUSES.saved, entry: check.entry };
    case RECORDED_CHECK_STATUSES.different:
      return { status: RECORD_OUTCOME_STATUSES.recordedWithOtherData };
    case RECORDED_CHECK_STATUSES.absent:
      return { status: RECORD_OUTCOME_STATUSES.idTaken };
    default:
      return { status: RECORD_OUTCOME_STATUSES.unverified };
  }
}

async function recordOrCheck(
  request: RecordCultivationLogEntryRequest
): Promise<RecordOutcome> {
  try {
    return {
      status: RECORD_OUTCOME_STATUSES.saved,
      entry: await recordCultivationLogEntry(request)
    };
  } catch (error) {
    if (!isConflictError(error)) throw error;
    return outcomeOfConflict(await checkRecordedEntry(request));
  }
}

async function deleteOrForget({
  id,
  reopensReminders
}: RemovedLogEntry): Promise<RemoveOutcome> {
  try {
    await deleteCultivationLogEntry(id, { reopensReminders });
    return REMOVE_OUTCOMES.deleted;
  } catch (error) {
    if (isNotFoundError(error)) return REMOVE_OUTCOMES.alreadyGone;
    throw error;
  }
}

function refreshCrops(queryClient: QueryClient, userId: string) {
  return Promise.all([
    queryClient.invalidateQueries({
      queryKey: bedKeys.withCrops(userId)
    }),
    queryClient.invalidateQueries({
      queryKey: plantInstanceKeys.lists(userId)
    })
  ]);
}

function refreshGarden(queryClient: QueryClient, userId: string) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: locationKeys.lists(userId) }),
    refreshCrops(queryClient, userId)
  ]);
}

function refreshSownCrops(queryClient: QueryClient, userId: string) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: locationKeys.layouts() }),
    refreshCrops(queryClient, userId)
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
      const { kind } = mapCultivationLogWriteError(error, request);
      if (kind === LOG_WRITE_FAILURE_KINDS.unconfirmed) await refreshLists();
      if (kind === LOG_WRITE_FAILURE_KINDS.missing)
        await refreshGarden(queryClient, userId);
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
      if (
        check.status === RECORDED_CHECK_STATUSES.same ||
        check.status === RECORDED_CHECK_STATUSES.different
      ) {
        await refreshLists();
      }
      return check;
    },
    [refreshLists]
  );

  const refreshReminders = useCallback(
    () =>
      queryClient.invalidateQueries({ queryKey: reminderKeys.lists(userId) }),
    [queryClient, userId]
  );

  const forgetEntry = useCallback(
    async (
      outcome: RemoveOutcome,
      { id, type, reopensReminders }: RemovedLogEntry
    ) => {
      const mayHaveReopened =
        reopensReminders || outcome === REMOVE_OUTCOMES.alreadyGone;
      queryClient.setQueriesData<CachedCultivationLog>(
        { queryKey: cultivationLogKeys.lists(userId) },
        (cached) => withoutLogEntry(cached, id)
      );
      await Promise.all([
        refreshLists(),
        type === LOG_TYPES.sowing && refreshSownCrops(queryClient, userId),
        mayHaveReopened && refreshReminders()
      ]);
    },
    [queryClient, userId, refreshLists, refreshReminders]
  );

  const handleRemoveError = useCallback(
    async (error: unknown, { reopensReminders }: RemovedLogEntry) => {
      const isForbidden = error instanceof ApiError && error.status === 403;
      await Promise.all([
        (isForbidden || reopensReminders) && refreshLists(),
        reopensReminders && refreshReminders()
      ]);
    },
    [refreshLists, refreshReminders]
  );

  const { mutateAsync: remove } = useMutation({
    mutationFn: deleteOrForget,
    onSuccess: forgetEntry,
    onError: handleRemoveError
  });

  return { record, verify, remove, refreshLists };
}
