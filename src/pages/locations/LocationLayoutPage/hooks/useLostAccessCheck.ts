import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { ApiError } from '../../../../shared/errors/ApiError';
import { locationKeys } from '../../../../shared/reactQuery/locationKeys';

const NOT_FOUND_STATUS = 404;

export function useLostAccessCheck(sharedLocationId: string | undefined): void {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!sharedLocationId) return;
    return queryClient.getMutationCache().subscribe((event) => {
      if (event.type !== 'updated' || event.action.type !== 'error') return;
      const { error } = event.action;
      if (error instanceof ApiError && error.status === NOT_FOUND_STATUS) {
        void queryClient.invalidateQueries({
          queryKey: locationKeys.layout(sharedLocationId)
        });
      }
    });
  }, [queryClient, sharedLocationId]);
}
