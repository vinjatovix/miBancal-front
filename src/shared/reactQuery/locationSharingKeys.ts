export const locationSharingKeys = {
  all: (userId: string) => ['location-sharing', userId] as const,
  invitations: (userId: string) =>
    [...locationSharingKeys.all(userId), 'invitations'] as const,
  invitedEmails: (userId: string, locationId: string) =>
    [...locationSharingKeys.all(userId), 'invited-emails', locationId] as const,
  editors: (userId: string, locationId: string) =>
    [...locationSharingKeys.all(userId), 'editors', locationId] as const
};
