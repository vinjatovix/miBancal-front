import { LOCATION_PERMISSIONS } from '../../../src/types/Location/Location';
import type {
  GrantedLocationAccess,
  InvitationRequestAccepted,
  InvitedEmail,
  LocationEditor,
  LocationInvitation
} from '../../../src/types/Location/LocationSharing';

export const SHARED_LOCATION_ID = '11111111-1111-4111-8111-111111111111';

export function buildLocationInvitation(
  overrides: Partial<LocationInvitation> = {}
): LocationInvitation {
  return {
    id: '22222222-2222-4222-8222-222222222222',
    locationName: 'Huerto del río',
    invitedBy: 'lucia',
    sentAt: '2026-12-20T10:00:00.000Z',
    expiresAt: '2026-12-27T10:00:00.000Z',
    ...overrides
  };
}

export function buildInvitedEmail(
  overrides: Partial<InvitedEmail> = {}
): InvitedEmail {
  return {
    id: '33333333-3333-4333-8333-333333333333',
    email: 'amiga@example.com',
    sentAt: '2026-12-20T10:00:00.000Z',
    expiresAt: '2026-12-27T10:00:00.000Z',
    ...overrides
  };
}

export function buildInvitationRequestAccepted(
  overrides: Partial<InvitationRequestAccepted> = {}
): InvitationRequestAccepted {
  return {
    ...buildInvitedEmail(),
    notice: 'The invitation only arrives if this email has an active account.',
    ...overrides
  };
}

export function buildLocationEditor(
  overrides: Partial<LocationEditor> = {}
): LocationEditor {
  return {
    id: '44444444-4444-4444-8444-444444444444',
    username: 'mateo',
    since: '2026-12-21T10:00:00.000Z',
    ...overrides
  };
}

export function buildGrantedLocationAccess(
  overrides: Partial<GrantedLocationAccess> = {}
): GrantedLocationAccess {
  return {
    locationId: SHARED_LOCATION_ID,
    permission: LOCATION_PERMISSIONS.editor,
    since: '2026-12-21T10:00:00.000Z',
    ...overrides
  };
}

export function buildPage<T>(data: readonly T[], totalPages = 1, page = 1) {
  return {
    data,
    pagination: { page, limit: 100, totalPages, totalItems: data.length }
  };
}
