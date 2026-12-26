import { act, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import '../../../../src/i18n/messages/settings';
import { useDeleteAccount } from '../../../../src/pages/settings/hooks/useDeleteAccount';
import { forgetUnconfirmedDeletion } from '../../../../src/pages/settings/utils/unconfirmedDeletion';
import {
  notifySessionPurged,
  setStoredToken
} from '../../../../src/shared/auth/session';
import { toastStore } from '../../../../src/shared/toast/toastStore';
import {
  OTHER_SESSION_TEST_TOKEN,
  SESSION_TEST_TOKEN
} from '../../../fixtures/auth/authFixtures';
import {
  DELETION_MAYBE_REGISTERED,
  DELETION_PROBABLY_REGISTERED
} from '../../../fixtures/users/accountDeletion';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import {
  errorResponse,
  okResponse,
  stubFetchHeld
} from '../../../test-utils/stubFetch';
import { silenceConsoleError } from '../../../test-utils/unexpectedErrorReports';

const ACCEPTED = 202;
const SERVER_ERROR = 500;
const CONFLICT = 409;
const TOO_MANY_REQUESTS = 429;
const UNAUTHORIZED = 401;

function renderDeletion() {
  const captured = {} as { current: ReturnType<typeof useDeleteAccount> };
  function Capture() {
    captured.current = useDeleteAccount();
    return null;
  }
  const { router } = renderWithProviders(<Capture />, {
    initialToken: SESSION_TEST_TOKEN,
    route: '/settings',
    path: '/settings',
    exits: [{ path: '/', element: <p>Home</p> }]
  });
  const leaveAndReturn = async () => {
    await act(async () => router?.navigate('/'));
    await act(async () => router?.navigate('/settings'));
  };
  return { captured, leaveAndReturn };
}

type Captured = ReturnType<typeof renderDeletion>['captured'];

async function startDeletion(captured: Captured, status: number) {
  const { fetchMock, releaseAll } = stubFetchHeld(() =>
    errorResponse(status, { message: 'Failed' })
  );
  act(() => captured.current.deleteAccount());
  await waitFor(() => expect(fetchMock).toHaveBeenCalledOnce());
  await waitFor(() => expect(captured.current.isDeleting).toBe(true));
  return { fetchMock, releaseAll };
}

async function failWith(captured: Captured, status: number) {
  const { releaseAll } = await startDeletion(captured, status);
  act(() => releaseAll());
  await waitFor(() => expect(captured.current.isDeleting).toBe(false));
}

function shownMessages() {
  return toastStore.getSnapshot().map(({ message }) => message);
}

describe('useDeleteAccount after an attempt without confirmation', () => {
  beforeEach(() => {
    silenceConsoleError();
  });

  afterEach(() => {
    forgetUnconfirmedDeletion();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it.each([
    ['forgets it after a 409', CONFLICT, []],
    ['keeps it after a 429', TOO_MANY_REQUESTS, [DELETION_PROBABLY_REGISTERED]]
  ])('%s', async (_case, status, messages) => {
    const { captured } = renderDeletion();
    await failWith(captured, SERVER_ERROR);
    await failWith(captured, status);

    act(() => notifySessionPurged());

    expect(shownMessages()).toEqual(messages);
  });

  it('forgets it as soon as the server accepts the deletion', async () => {
    const { captured } = renderDeletion();
    await failWith(captured, SERVER_ERROR);
    const { fetchMock, releaseAll } = stubFetchHeld(() => ({
      ...okResponse(undefined),
      status: ACCEPTED
    }));
    act(() => captured.current.deleteAccount());
    await waitFor(() => expect(fetchMock).toHaveBeenCalledOnce());
    setStoredToken(OTHER_SESSION_TEST_TOKEN);
    act(() => releaseAll());
    await waitFor(() => expect(captured.current.isDeleting).toBe(false));

    act(() => notifySessionPurged());

    expect(shownMessages()).toEqual([]);
  });

  it('stays in progress when the person comes back to the page', async () => {
    const { captured, leaveAndReturn } = renderDeletion();
    const { fetchMock, releaseAll } = await startDeletion(captured, CONFLICT);
    await leaveAndReturn();
    expect(captured.current.isDeleting).toBe(true);

    act(() => captured.current.deleteAccount());

    expect(fetchMock).toHaveBeenCalledOnce();
    act(() => releaseAll());
    await waitFor(() => expect(captured.current.isDeleting).toBe(false));
  });

  it('explains a second attempt that receives a 401', async () => {
    const { captured } = renderDeletion();
    await failWith(captured, SERVER_ERROR);

    await failWith(captured, UNAUTHORIZED);

    expect(shownMessages()).toEqual([DELETION_PROBABLY_REGISTERED]);
    expect(captured.current.failure).toBeNull();
  });

  it.each([TOO_MANY_REQUESTS, UNAUTHORIZED])(
    'does not explain anything when the only answer is a %i',
    async (status) => {
      const { captured } = renderDeletion();
      await failWith(captured, status);

      act(() => notifySessionPurged());

      expect(shownMessages()).toEqual([]);
    }
  );

  it.each([
    [SERVER_ERROR, [DELETION_MAYBE_REGISTERED]],
    [CONFLICT, []],
    [TOO_MANY_REQUESTS, []]
  ])(
    'handles a %i that arrives when the session has ended',
    async (status, messages) => {
      const { captured } = renderDeletion();
      const { releaseAll } = await startDeletion(captured, status);
      act(() => notifySessionPurged());

      act(() => releaseAll());

      await waitFor(() => expect(captured.current.isDeleting).toBe(false));
      expect(shownMessages()).toEqual(messages);
    }
  );
});
