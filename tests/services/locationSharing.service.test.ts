import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  acceptLocationInvitation,
  declineLocationInvitation,
  getInvitedEmails,
  getLocationEditors,
  getLocationInvitations,
  inviteToLocation,
  leaveSharedLocation,
  revokeLocationEditor,
  withdrawInvitedEmail
} from '../../src/services/locationSharing.service';
import {
  buildGrantedLocationAccess,
  buildInvitationRequestAccepted,
  buildInvitedEmail,
  buildLocationEditor,
  buildLocationInvitation,
  buildPage
} from '../fixtures/locationSharing/buildLocationSharing';
import {
  API_URL,
  lastRequest,
  okResponse,
  requestUrls,
  stubFetchOk,
  stubFetchSequence
} from '../test-utils/stubFetch';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('locationSharing.service', () => {
  it.each([
    [
      'invitations',
      getLocationInvitations,
      '/location-invitations',
      buildLocationInvitation()
    ],
    [
      'invited emails',
      () => getInvitedEmails('loc-1'),
      '/locations/loc-1/invited-emails',
      buildInvitedEmail()
    ],
    [
      'editors',
      () => getLocationEditors('loc-1'),
      '/locations/loc-1/editors',
      buildLocationEditor()
    ]
  ])('reads the %s with the exact address', async (_name, read, path, item) => {
    const fetchMock = stubFetchOk(buildPage([item]));

    await expect(read()).resolves.toEqual([item]);

    expect(requestUrls(fetchMock)).toEqual([
      `${API_URL}/api/v1${path}?pagination[page]=1&pagination[limit]=100`
    ]);
  });

  it('reads every page of a long list', async () => {
    const first = buildLocationInvitation({ id: 'inv-1' });
    const second = buildLocationInvitation({ id: 'inv-2' });
    stubFetchSequence(
      okResponse(buildPage([first], 2)),
      okResponse(buildPage([second], 2, 2))
    );

    await expect(getLocationInvitations()).resolves.toEqual([first, second]);
  });

  it('accepts an invitation and returns the granted access', async () => {
    const granted = buildGrantedLocationAccess();
    const fetchMock = stubFetchOk(granted);

    await expect(acceptLocationInvitation('inv-1')).resolves.toEqual(granted);

    expect(lastRequest(fetchMock)).toMatchObject({
      url: `${API_URL}/api/v1/location-invitations/inv-1/accept`,
      init: { method: 'POST' }
    });
  });

  it('sends the invited email in the body', async () => {
    const accepted = buildInvitationRequestAccepted();
    const fetchMock = stubFetchSequence({
      ...okResponse(accepted),
      status: 202
    });

    await expect(
      inviteToLocation('loc-1', { email: 'amiga@example.com' })
    ).resolves.toEqual(accepted);

    expect(lastRequest(fetchMock)).toMatchObject({
      url: `${API_URL}/api/v1/locations/loc-1/invited-emails`,
      init: {
        method: 'POST',
        body: JSON.stringify({ email: 'amiga@example.com' })
      }
    });
  });

  it.each([
    [
      'declines an invitation',
      () => declineLocationInvitation('inv-1'),
      'POST',
      '/location-invitations/inv-1/decline'
    ],
    [
      'withdraws an invited email',
      () => withdrawInvitedEmail('loc-1', 'mail-1'),
      'DELETE',
      '/locations/loc-1/invited-emails/mail-1'
    ],
    [
      'removes an editor',
      () => revokeLocationEditor('loc-1', 'editor-1'),
      'DELETE',
      '/locations/loc-1/editors/editor-1'
    ],
    [
      'leaves a shared location',
      () => leaveSharedLocation('loc-1'),
      'DELETE',
      '/locations/loc-1/editors/me'
    ]
  ])('%s', async (_name, run, method, path) => {
    const fetchMock = stubFetchOk(undefined);

    await expect(run()).resolves.toBeUndefined();

    expect(lastRequest(fetchMock)).toMatchObject({
      url: `${API_URL}/api/v1${path}`,
      init: { method }
    });
  });
});
