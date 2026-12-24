import { notifyManager, type QueryClient } from '@tanstack/react-query';

import { bedKeys } from '../../../../shared/reactQuery/bedKeys';
import { invalidateBedCrops } from '../../../../shared/reactQuery/plantInstanceKeys';

function refreshedDataReachesComponents(): Promise<void> {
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
