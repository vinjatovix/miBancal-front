import { useMutation, useQueryClient } from '@tanstack/react-query';

import { leaveSharedLocation } from '../../../../services/locationSharing.service';
import { useAuth } from '../../../../shared/auth/useAuth';
import { bedKeys } from '../../../../shared/reactQuery/bedKeys';
import { cultivationLogKeys } from '../../../../shared/reactQuery/cultivationLogKeys';
import { locationKeys } from '../../../../shared/reactQuery/locationKeys';
import { reminderKeys } from '../../../../shared/reactQuery/reminderKeys';
import { seedLotKeys } from '../../../../shared/reactQuery/seedLotKeys';

export function useLeaveLocation() {
  const { user } = useAuth();
  const userId = user?.id ?? '';
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (locationId: string) => leaveSharedLocation(locationId),
    onSuccess: (_result, locationId) => {
      queryClient.removeQueries({ queryKey: locationKeys.layout(locationId) });
      queryClient.removeQueries({
        queryKey: locationKeys.detail(userId, locationId)
      });
      queryClient.removeQueries({ queryKey: bedKeys.all(userId) });
      queryClient.removeQueries({ queryKey: seedLotKeys.all(userId) });
    },
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: locationKeys.lists(userId) }),
        queryClient.invalidateQueries({
          queryKey: cultivationLogKeys.lists(userId)
        }),
        queryClient.invalidateQueries({ queryKey: reminderKeys.lists(userId) })
      ])
  });
}
