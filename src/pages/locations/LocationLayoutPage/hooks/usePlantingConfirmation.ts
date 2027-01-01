import {
  useIsMutating,
  useMutation,
  useQueryClient
} from '@tanstack/react-query';
import { useCallback } from 'react';

import { t } from '../../../../i18n/core/t';
import '../../../../i18n/messages/plantingConfirmation';
import { useAuth } from '../../../../shared/auth/useAuth';
import { useToastActions } from '../../../../shared/toast/useToast';
import { invalidateSavedLayout } from './layoutBedInvalidation';
import type { NameOf } from './layoutConflictMessages';
import { batchUpdateCrops, persistPerBed } from './layoutPlantingOperations';
import {
  classifyLayoutSaveError,
  LAYOUT_SAVE_RESULTS
} from './layoutSaveFailure';
import type { PlantingToConfirm } from './plantingsToConfirm';

export interface PlantingConfirmation {
  readonly confirm: (plantings: readonly PlantingToConfirm[]) => Promise<void>;
  readonly isConfirming: boolean;
}

interface ConfirmationFailure {
  readonly error: unknown;
  readonly unconfirmedBedIds: readonly string[];
}

const CONFIRMATION_KEY = ['plantingConfirmation'] as const;
const BED_LIST = new Intl.ListFormat('es', { type: 'conjunction' });

function bedIdsOf(plantings: readonly PlantingToConfirm[]): readonly string[] {
  return [...new Set(plantings.map(({ bedId }) => bedId))];
}

function groupByBed(
  plantings: readonly PlantingToConfirm[]
): ReadonlyMap<string, readonly PlantingToConfirm[]> {
  return new Map(
    bedIdsOf(plantings).map((bedId) => [
      bedId,
      plantings.filter((planting) => planting.bedId === bedId)
    ])
  );
}

async function sendPlantings(
  plantings: readonly PlantingToConfirm[]
): Promise<ConfirmationFailure | null> {
  const confirmedIds = new Set<string>();
  try {
    await persistPerBed(
      groupByBed(plantings),
      (items) =>
        batchUpdateCrops(
          items.map(({ id, version, plantedAt }) => ({
            id,
            version,
            boughtSeedling: { plantedAt }
          }))
        ),
      (items) => {
        for (const { id } of items) confirmedIds.add(id);
      }
    );
    return null;
  } catch (error) {
    return {
      error,
      unconfirmedBedIds: bedIdsOf(
        plantings.filter(({ id }) => !confirmedIds.has(id))
      )
    };
  }
}

function failureMessage(error: unknown): string {
  const { kind } = classifyLayoutSaveError(
    error,
    new Map(),
    new Map(),
    () => undefined
  );
  switch (kind) {
    case LAYOUT_SAVE_RESULTS.offline:
      return t('errors.offline.message');
    case LAYOUT_SAVE_RESULTS.concurrentModification:
    case LAYOUT_SAVE_RESULTS.preconditionFailed:
      return t('plantingConfirmation.changed_elsewhere');
    default:
      return t('plantingConfirmation.error');
  }
}

function confirmedMessage(count: number): string {
  return count === 1
    ? t('plantingConfirmation.confirmed_one')
    : t('plantingConfirmation.confirmed', { count });
}

export function usePlantingConfirmation(
  nameOfBed: NameOf
): PlantingConfirmation {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const userId = user?.id ?? '';
  const { showErrorToast, showSuccessToast } = useToastActions();
  const isConfirming = useIsMutating({ mutationKey: CONFIRMATION_KEY }) > 0;

  const { mutateAsync } = useMutation({
    mutationKey: CONFIRMATION_KEY,
    mutationFn: async (plantings: readonly PlantingToConfirm[]) => {
      const failure = await sendPlantings(plantings);
      if (failure) {
        showErrorToast({
          title: t('plantingConfirmation.unconfirmed', {
            beds: BED_LIST.format(failure.unconfirmedBedIds.map(nameOfBed))
          }),
          message: failureMessage(failure.error)
        });
      } else {
        showSuccessToast(confirmedMessage(plantings.length));
      }
      await invalidateSavedLayout(queryClient, userId, bedIdsOf(plantings));
    }
  });

  const confirm = useCallback(
    async (plantings: readonly PlantingToConfirm[]) => {
      const isRunning =
        queryClient.isMutating({ mutationKey: CONFIRMATION_KEY }) > 0;
      if (isRunning || plantings.length === 0) return;
      await mutateAsync(plantings);
    },
    [queryClient, mutateAsync]
  );

  return { confirm, isConfirming };
}
