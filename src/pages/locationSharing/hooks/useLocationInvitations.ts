import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  acceptLocationInvitation,
  declineLocationInvitation,
  getLocationInvitations
} from '../../../services/locationSharing.service';
import { useAuth } from '../../../shared/auth/useAuth';
import { locationKeys } from '../../../shared/reactQuery/locationKeys';
import { locationSharingKeys } from '../../../shared/reactQuery/locationSharingKeys';
import { LOCATION_SHARING_QUERY_DEFAULTS } from '../../../shared/reactQuery/queryDefaults';

export function useLocationInvitations() {
  const { user } = useAuth();
  const userId = user?.id ?? '';
  const queryClient = useQueryClient();
  const invitationsKey = locationSharingKeys.invitations(userId);

  const query = useQuery({
    queryKey: invitationsKey,
    queryFn: getLocationInvitations,
    enabled: userId !== '',
    ...LOCATION_SHARING_QUERY_DEFAULTS
  });

  const refreshInvitations = () =>
    queryClient.invalidateQueries({ queryKey: invitationsKey });

  const accept = useMutation({
    mutationFn: acceptLocationInvitation,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: locationKeys.all(userId) }),
    onSettled: refreshInvitations
  });

  const decline = useMutation({
    mutationFn: declineLocationInvitation,
    onSettled: refreshInvitations
  });

  return { query, accept, decline };
}
