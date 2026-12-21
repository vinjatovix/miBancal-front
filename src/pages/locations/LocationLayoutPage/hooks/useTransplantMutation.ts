import { useMutation, useQueryClient } from '@tanstack/react-query';

import { transplantPlantInstances } from '../../../../services/plantInstances.service';
import { useAuth } from '../../../../shared/auth/useAuth';
import { cultivationLogKeys } from '../../../../shared/reactQuery/cultivationLogKeys';
import { locationKeys } from '../../../../shared/reactQuery/locationKeys';
import { reminderKeys } from '../../../../shared/reactQuery/reminderKeys';
import type { TransplantPlantInstancesRequest } from '../../../../types/PlantInstance/PlantInstance';
import { invalidateSavedBeds } from './layoutBedInvalidation';

export interface TransplantSubmission {
  readonly request: TransplantPlantInstancesRequest;
  readonly sourceBedIds: readonly string[];
  readonly destinationBedId: string;
  readonly sourceLocationId: string;
  readonly destinationLocationId: string;
}

export function useTransplantMutation() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const userId = user?.id ?? '';

  return useMutation({
    mutationFn: (submission: TransplantSubmission) =>
      transplantPlantInstances(submission.request),
    retry: false,
    onSuccess: async (_data, submission) => {
      const locationIds = new Set([
        submission.sourceLocationId,
        submission.destinationLocationId
      ]);
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: cultivationLogKeys.lists(userId)
        }),
        queryClient.invalidateQueries({ queryKey: reminderKeys.lists(userId) }),
        ...[...locationIds].map((locationId) =>
          queryClient.invalidateQueries({
            queryKey: locationKeys.anomalyOutlook(userId, locationId)
          })
        )
      ]);
    },
    onSettled: async (_data, _error, submission) => {
      await invalidateSavedBeds(queryClient, userId, [
        ...new Set([...submission.sourceBedIds, submission.destinationBedId])
      ]);
    }
  });
}
