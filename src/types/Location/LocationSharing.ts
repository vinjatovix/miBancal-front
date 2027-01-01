import type { LOCATION_PERMISSIONS } from './Location';

export interface InviteToLocationRequest {
  readonly email: string;
}

export interface InvitedEmail {
  readonly id: string;
  readonly email: string;
  readonly sentAt: string;
  readonly expiresAt: string;
}

export interface InvitationRequestAccepted extends InvitedEmail {
  readonly notice: string;
}

export interface LocationEditor {
  readonly id: string;
  readonly username: string;
  readonly since: string;
}

export interface LocationInvitation {
  readonly id: string;
  readonly locationName: string;
  readonly invitedBy: string;
  readonly sentAt: string;
  readonly expiresAt: string;
}

export interface GrantedLocationAccess {
  readonly locationId: string;
  readonly permission: typeof LOCATION_PERMISSIONS.editor;
  readonly since: string;
}
