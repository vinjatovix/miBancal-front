import type { QueryClient } from '@tanstack/react-query';

import { bedKeys } from '../../../../shared/reactQuery/bedKeys';
import { invalidateBedCrops } from '../../../../shared/reactQuery/plantInstanceKeys';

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
}
