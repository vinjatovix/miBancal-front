import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';

import {
  createSeedLot,
  deleteSeedLot,
  updateSeedLot
} from '../../../services/seedLots.service';
import { useAuth } from '../../../shared/auth/useAuth';
import { ApiError } from '../../../shared/errors/ApiError';
import { PreconditionFailedError } from '../../../shared/errors/PreconditionFailedError';
import {
  seedLotKeys,
  seedLotMutationKeys
} from '../../../shared/reactQuery/seedLotKeys';
import type {
  CreateSeedLot,
  SeedLot,
  UpdateSeedLot
} from '../../../types/SeedLot/SeedLot';

interface UpdateVariables {
  readonly lot: SeedLot;
  readonly patch: UpdateSeedLot;
}

export interface SeedLotMutations {
  readonly create: (input: CreateSeedLot) => Promise<SeedLot>;
  readonly update: (lot: SeedLot, patch: UpdateSeedLot) => Promise<SeedLot>;
  readonly remove: (lot: SeedLot) => Promise<void>;
}

export function useSeedLotMutations(): SeedLotMutations {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const userId = user?.id ?? '';

  const invalidateAll = useCallback(
    () => queryClient.invalidateQueries({ queryKey: seedLotKeys.all(userId) }),
    [queryClient, userId]
  );

  const handleMutationError = useCallback(
    async (error: unknown) => {
      if (
        error instanceof PreconditionFailedError ||
        (error instanceof ApiError && error.status === 412)
      ) {
        await invalidateAll();
      }
    },
    [invalidateAll]
  );

  const createMutation = useMutation({
    mutationKey: seedLotMutationKeys.all,
    mutationFn: (input: CreateSeedLot) => createSeedLot(input),
    onSuccess: invalidateAll,
    onError: handleMutationError
  });

  const updateMutation = useMutation({
    mutationKey: seedLotMutationKeys.all,
    mutationFn: ({ lot, patch }: UpdateVariables) => updateSeedLot(lot, patch),
    onSuccess: invalidateAll,
    onError: handleMutationError
  });

  const removeMutation = useMutation({
    mutationKey: seedLotMutationKeys.all,
    mutationFn: (lot: SeedLot) => deleteSeedLot(lot),
    onSuccess: invalidateAll,
    onError: handleMutationError
  });

  const { mutateAsync: createAsync } = createMutation;
  const { mutateAsync: updateAsync } = updateMutation;
  const { mutateAsync: removeAsync } = removeMutation;

  const create = useCallback(
    (input: CreateSeedLot) => createAsync(input),
    [createAsync]
  );
  const update = useCallback(
    (lot: SeedLot, patch: UpdateSeedLot) => updateAsync({ lot, patch }),
    [updateAsync]
  );
  const remove = useCallback((lot: SeedLot) => removeAsync(lot), [removeAsync]);

  return { create, update, remove };
}
