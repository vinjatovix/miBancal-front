import { QueryBuilder } from '../shared/api/QueryBuilder';
import type { PaginatedResponse } from '../types/api';
import type {
  GrantedLocationAccess,
  InvitationRequestAccepted,
  InvitedEmail,
  InviteToLocationRequest,
  LocationEditor,
  LocationInvitation
} from '../types/Location/LocationSharing';
import { apiFetch } from './api';
import { readAllPages } from './batchRead';
import { PAGINATION_LIMIT_MAX, PAGINATION_QUERY_KEYS } from './listQuery';

const INVITATIONS_PATH = '/api/v1/location-invitations';

function invitedEmailsPath(locationId: string): string {
  return `/api/v1/locations/${locationId}/invited-emails`;
}

function editorsPath(locationId: string): string {
  return `/api/v1/locations/${locationId}/editors`;
}

function readWholeList<T>(path: string): Promise<readonly T[]> {
  return readAllPages((page) => {
    const query = QueryBuilder.create()
      .add(PAGINATION_QUERY_KEYS.page, page)
      .add(PAGINATION_QUERY_KEYS.limit, PAGINATION_LIMIT_MAX)
      .build();
    return apiFetch<PaginatedResponse<T>>(`${path}?${query}`);
  });
}

export function getLocationInvitations(): Promise<
  readonly LocationInvitation[]
> {
  return readWholeList(INVITATIONS_PATH);
}

export function acceptLocationInvitation(
  id: string
): Promise<GrantedLocationAccess> {
  return apiFetch(`${INVITATIONS_PATH}/${id}/accept`, { method: 'POST' });
}

export async function declineLocationInvitation(id: string): Promise<void> {
  await apiFetch<void>(`${INVITATIONS_PATH}/${id}/decline`, { method: 'POST' });
}

export function getInvitedEmails(
  locationId: string
): Promise<readonly InvitedEmail[]> {
  return readWholeList(invitedEmailsPath(locationId));
}

export function inviteToLocation(
  locationId: string,
  request: InviteToLocationRequest
): Promise<InvitationRequestAccepted> {
  return apiFetch(invitedEmailsPath(locationId), {
    method: 'POST',
    body: JSON.stringify(request)
  });
}

export async function withdrawInvitedEmail(
  locationId: string,
  invitedEmailId: string
): Promise<void> {
  await apiFetch<void>(`${invitedEmailsPath(locationId)}/${invitedEmailId}`, {
    method: 'DELETE'
  });
}

export function getLocationEditors(
  locationId: string
): Promise<readonly LocationEditor[]> {
  return readWholeList(editorsPath(locationId));
}

export async function revokeLocationEditor(
  locationId: string,
  editorId: string
): Promise<void> {
  await apiFetch<void>(`${editorsPath(locationId)}/${editorId}`, {
    method: 'DELETE'
  });
}

export async function leaveSharedLocation(locationId: string): Promise<void> {
  await apiFetch<void>(`${editorsPath(locationId)}/me`, { method: 'DELETE' });
}
