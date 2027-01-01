import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { useAuth } from '../auth/useAuth';
import { locationKeys } from '../reactQuery/locationKeys';

export function useGoneLocationRefresh(): void {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const userId = user?.id ?? '';

  useEffect(() => {
    void queryClient.invalidateQueries({
      queryKey: locationKeys.lists(userId)
    });
  }, [queryClient, userId]);
}
