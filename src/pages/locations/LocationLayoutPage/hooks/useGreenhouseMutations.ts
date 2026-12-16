import { useCallback, useMemo, useState } from 'react';

import { t } from '../../../../i18n/core/t';
import { createGreenhouse } from '../../../../services/greenhouses.service';
import { useToastActions } from '../../../../shared/toast/useToast';
import { environmentChanges } from '../../../../shared/utils/greenhouse/environmentChanges';
import type { CreateGreenhouseRequest } from '../../../../types/Greenhouse/Greenhouse';
import {
  classifyGreenhouseError,
  needsReload,
  type GreenhouseFailure,
  type GreenhouseWriteOutcome
} from './greenhouseWriteOutcome';
import {
  environmentChangedMessage,
  type NameOf
} from './layoutConflictMessages';
import { useLayoutRefresh } from './useLayoutRefresh';

export interface UseGreenhouseMutationsParams {
  readonly locationId: string;
  readonly nameOf: NameOf;
}

export interface GreenhouseMutations {
  readonly create: (
    body: CreateGreenhouseRequest
  ) => Promise<GreenhouseWriteOutcome>;
  readonly pending: boolean;
}

type Operation = 'create' | 'update' | 'remove';

function reloadMessage(
  operation: Operation,
  failure: GreenhouseFailure
): string | null {
  if (failure.kind === 'concurrent') return t('bed.layout.concurrency_warning');
  if (failure.kind === 'unconfirmed') {
    return t('bed.layout.greenhouse.create_unconfirmed');
  }
  if (failure.kind !== 'notFound') return null;
  return operation === 'create'
    ? t('errors.notFound.message')
    : t('bed.layout.greenhouse.not_found');
}

export function useGreenhouseMutations({
  locationId,
  nameOf
}: UseGreenhouseMutationsParams): GreenhouseMutations {
  const toast = useToastActions();
  const refresh = useLayoutRefresh(locationId);
  const [pending, setPending] = useState(false);

  const succeed = useCallback(async (): Promise<GreenhouseWriteOutcome> => {
    const previous = refresh.cached()?.layout;
    const reloaded = await refresh.reload();
    await refresh.invalidateRelated();
    const message = previous
      ? environmentChangedMessage(environmentChanges(previous, reloaded.layout))
      : null;
    if (message) toast.showToast({ message, variant: 'info' });
    return { kind: 'done' };
  }, [refresh, toast]);

  const fail = useCallback(
    async (
      operation: Operation,
      error: unknown
    ): Promise<GreenhouseWriteOutcome> => {
      const failure = classifyGreenhouseError(error, nameOf);
      if (!needsReload(failure)) return failure;
      await refresh.reload().catch(() => undefined);
      const message = reloadMessage(operation, failure);
      if (message) {
        toast.showToast({
          message,
          variant: failure.kind === 'notFound' ? 'error' : 'warning'
        });
      }
      return failure;
    },
    [nameOf, refresh, toast]
  );

  const run = useCallback(
    async (
      operation: Operation,
      write: () => Promise<unknown>
    ): Promise<GreenhouseWriteOutcome> => {
      setPending(true);
      try {
        const failed = await write().then(
          () => null,
          (error: unknown) => ({ error })
        );
        return await (failed ? fail(operation, failed.error) : succeed());
      } finally {
        setPending(false);
      }
    },
    [fail, succeed]
  );

  const create = useCallback(
    (body: CreateGreenhouseRequest) =>
      run('create', () => createGreenhouse(locationId, body)),
    [run, locationId]
  );

  return useMemo(() => ({ create, pending }), [create, pending]);
}
