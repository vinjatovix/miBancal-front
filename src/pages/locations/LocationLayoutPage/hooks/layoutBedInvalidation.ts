import { notifyManager, type QueryClient } from '@tanstack/react-query';

import { bedKeys } from '../../../../shared/reactQuery/bedKeys';
import { cultivationLogKeys } from '../../../../shared/reactQuery/cultivationLogKeys';
import { invalidateBedCrops } from '../../../../shared/reactQuery/plantInstanceKeys';

export function refreshedDataReachesComponents(): Promise<void> {
  return new Promise((resolve) => notifyManager.schedule(resolve));
}

export async function invalidateSavedBeds(
  queryClient: QueryClient,
  userId: string,
  bedIds: readonly string[]
): Promise<void> {
  await Promise.all([
    invalidateBedCrops(queryClient, userId, bedIds),
    ...bedIds.map((bedId) =>
      queryClient.invalidateQueries({ queryKey: bedKeys.detail(userId, bedId) })
    )
  ]);
  await refreshedDataReachesComponents();
}

export async function invalidateSavedLayout(
  queryClient: QueryClient,
  userId: string,
  bedIds: readonly string[]
): Promise<void> {
  await Promise.all([
    invalidateSavedBeds(queryClient, userId, bedIds),
    queryClient.invalidateQueries({
      queryKey: cultivationLogKeys.lists(userId)
    })
  ]);
}
