import { useCallback, useMemo, useState } from 'react';

import { t } from '../../../../i18n/core/t';
import {
  createGreenhouse,
  deleteGreenhouse,
  greenhouseEntityTag,
  updateGreenhouse
} from '../../../../services/greenhouses.service';
import { useToastActions } from '../../../../shared/toast/useToast';
import { environmentChanges } from '../../../../shared/utils/greenhouse/environmentChanges';
import type {
  CreateGreenhouseRequest,
  GreenhouseSummary,
  UpdateGreenhouseRequest
} from '../../../../types/Greenhouse/Greenhouse';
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
  readonly update: (
    greenhouse: GreenhouseSummary,
    values: GreenhouseValues
  ) => Promise<GreenhouseWriteOutcome>;
  readonly remove: (
    greenhouse: GreenhouseSummary
  ) => Promise<GreenhouseWriteOutcome>;
  readonly pending: boolean;
}

export type GreenhouseValues = Pick<
  GreenhouseSummary,
  'name' | 'width' | 'height'
>;

type Operation = 'create' | 'update' | 'remove';

function changedFields(
  greenhouse: GreenhouseSummary,
  values: GreenhouseValues
): UpdateGreenhouseRequest {
  return {
    ...(values.name === greenhouse.name ? {} : { name: values.name }),
    ...(values.width === greenhouse.width ? {} : { width: values.width }),
    ...(values.height === greenhouse.height ? {} : { height: values.height })
  };
}

function forOperation(
  operation: Operation,
  failure: GreenhouseFailure
): GreenhouseFailure {
  return operation !== 'create' && failure.kind === 'unconfirmed'
    ? { kind: 'concurrent' }
    : failure;
}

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
    const reloaded = await refresh.reload().catch(() => null);
    await refresh.invalidateRelated();
    if (!reloaded) {
      toast.showToast({
        message: t('bed.layout.greenhouse.reload_failed'),
        variant: 'warning'
      });
      return { kind: 'done' };
    }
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
      const failure = forOperation(
        operation,
        classifyGreenhouseError(error, nameOf)
      );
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

  const update = useCallback(
    async (greenhouse: GreenhouseSummary, values: GreenhouseValues) => {
      const patch = changedFields(greenhouse, values);
      if (Object.keys(patch).length === 0) return { kind: 'done' } as const;
      return run('update', () =>
        updateGreenhouse(
          locationId,
          greenhouse.id,
          patch,
          greenhouseEntityTag(greenhouse.version)
        )
      );
    },
    [run, locationId]
  );

  const remove = useCallback(
    (greenhouse: GreenhouseSummary) =>
      run('remove', () =>
        deleteGreenhouse(
          locationId,
          greenhouse.id,
          greenhouseEntityTag(greenhouse.version)
        )
      ),
    [run, locationId]
  );

  return useMemo(
    () => ({ create, update, remove, pending }),
    [create, update, remove, pending]
  );
}
