import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  getInvitedEmails,
  getLocationEditors,
  inviteToLocation,
  revokeLocationEditor,
  withdrawInvitedEmail
} from '../../../services/locationSharing.service';
import { useAuth } from '../../../shared/auth/useAuth';
import { locationSharingKeys } from '../../../shared/reactQuery/locationSharingKeys';
import { LOCATION_SHARING_QUERY_DEFAULTS } from '../../../shared/reactQuery/queryDefaults';

export function useInvitedEmails(locationId: string) {
  const { user } = useAuth();
  const userId = user?.id ?? '';
  return useQuery({
    queryKey: locationSharingKeys.invitedEmails(userId, locationId),
    queryFn: () => getInvitedEmails(locationId),
    enabled: userId !== '',
    ...LOCATION_SHARING_QUERY_DEFAULTS
  });
}

export function useLocationEditors(locationId: string) {
  const { user } = useAuth();
  const userId = user?.id ?? '';
  return useQuery({
    queryKey: locationSharingKeys.editors(userId, locationId),
    queryFn: () => getLocationEditors(locationId),
    enabled: userId !== '',
    ...LOCATION_SHARING_QUERY_DEFAULTS
  });
}

export function useLocationSharingMutations(locationId: string) {
  const { user } = useAuth();
  const userId = user?.id ?? '';
  const queryClient = useQueryClient();

  const refreshPeople = () =>
    Promise.all([
      queryClient.invalidateQueries({
        queryKey: locationSharingKeys.invitedEmails(userId, locationId)
      }),
      queryClient.invalidateQueries({
        queryKey: locationSharingKeys.editors(userId, locationId)
      })
    ]);

  const invite = useMutation({
    mutationFn: (email: string) => inviteToLocation(locationId, { email }),
    onSettled: refreshPeople
  });

  const withdraw = useMutation({
    mutationFn: (invitedEmailId: string) =>
      withdrawInvitedEmail(locationId, invitedEmailId),
    onSettled: refreshPeople
  });

  const revoke = useMutation({
    mutationFn: (editorId: string) =>
      revokeLocationEditor(locationId, editorId),
    onSettled: refreshPeople
  });

  return { invite, withdraw, revoke };
}
