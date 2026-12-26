import { act, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import '../../../../src/i18n/messages/settings';
import {
  SIGN_OUT_EVERYWHERE_FAILURES,
  useSignOutEverywhere
} from '../../../../src/pages/settings/hooks/useSignOutEverywhere';
import {
  forgetUnconfirmedDeletion,
  rememberUnconfirmedDeletion
} from '../../../../src/pages/settings/utils/unconfirmedDeletion';
import {
  getStoredToken,
  setStoredToken
} from '../../../../src/shared/auth/session';
import {
  TOAST_VARIANTS,
  toastStore
} from '../../../../src/shared/toast/toastStore';
import {
  OTHER_SESSION_TEST_TOKEN,
  SESSION_TEST_TOKEN
} from '../../../fixtures/auth/authFixtures';
import {
  SIGN_OUT_EVERYWHERE_REJECTED,
  SIGN_OUT_EVERYWHERE_SUCCESS
} from '../../../fixtures/auth/signOutEverywhere';
import { DELETION_PROBABLY_REGISTERED } from '../../../fixtures/users/accountDeletion';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import {
  errorResponse,
  okResponse,
  stubFetchHeld
} from '../../../test-utils/stubFetch';
import {
  getUnexpectedErrorReports,
  silenceConsoleError
} from '../../../test-utils/unexpectedErrorReports';

const NO_CONTENT = 204;

function answerWith(status: number) {
  return status === NO_CONTENT
    ? { ...okResponse(undefined), status }
    : errorResponse(status, { message: 'Failed' });
}

async function startSignOutEverywhere(status: number) {
  const held = stubFetchHeld(() => answerWith(status));
  const captured = {} as { current: ReturnType<typeof useSignOutEverywhere> };
  function Capture() {
    captured.current = useSignOutEverywhere();
    return null;
  }
  const { router, unmount } = renderWithProviders(<Capture />, {
    initialToken: SESSION_TEST_TOKEN,
    route: '/settings',
    path: '/settings',
    exits: [{ path: '/', element: <p>Home</p> }]
  });
  act(() => {
    captured.current.signOutEverywhere();
    captured.current.signOutEverywhere();
  });
  await waitFor(() => expect(held.fetchMock).toHaveBeenCalled());
  await waitFor(() => expect(captured.current.isSigningOut).toBe(true));
  return {
    captured,
    unmount,
    fetchMock: held.fetchMock,
    answer: () => act(async () => held.releaseAll()),
    leaveAndReturn: async () => {
      await act(async () => router?.navigate('/'));
      await act(async () => router?.navigate('/settings'));
    },
    router,
    currentPath: () => router?.state.location.pathname
  };
}

function shownMessages() {
  return toastStore.getSnapshot().map(({ message }) => message);
}

describe('useSignOutEverywhere', () => {
  let consoleError: ReturnType<typeof silenceConsoleError>;

  beforeEach(() => {
    consoleError = silenceConsoleError();
  });

  afterEach(() => {
    forgetUnconfirmedDeletion();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('goes home, ends the session and confirms it on a 204', async () => {
    const { answer, router, fetchMock } =
      await startSignOutEverywhere(NO_CONTENT);

    await answer();

    await waitFor(() => expect(getStoredToken()).toBeNull());
    expect(router?.state).toMatchObject({
      historyAction: 'REPLACE',
      location: { pathname: '/' }
    });
    expect(shownMessages()).toEqual([SIGN_OUT_EVERYWHERE_SUCCESS]);
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it('ends the session even if the page is no longer there', async () => {
    const { answer, unmount } = await startSignOutEverywhere(NO_CONTENT);
    unmount();

    await answer();

    await waitFor(() => expect(getStoredToken()).toBeNull());
  });

  it('stays in progress when the person comes back to the page', async () => {
    const { answer, captured, fetchMock, leaveAndReturn } =
      await startSignOutEverywhere(NO_CONTENT);
    await leaveAndReturn();
    expect(captured.current.isSigningOut).toBe(true);

    act(() => captured.current.signOutEverywhere());

    expect(fetchMock).toHaveBeenCalledOnce();
    await answer();
  });

  it.each([
    [409, SIGN_OUT_EVERYWHERE_FAILURES.nothingClosed, 0],
    [429, SIGN_OUT_EVERYWHERE_FAILURES.unconfirmed, 0],
    [500, SIGN_OUT_EVERYWHERE_FAILURES.unconfirmed, 1]
  ])('keeps the session open on a %i', async (status, failure, reports) => {
    const { answer, captured, currentPath } =
      await startSignOutEverywhere(status);

    await answer();

    await waitFor(() => expect(captured.current.failure).toBe(failure));
    expect(captured.current.isSigningOut).toBe(false);
    expect(getStoredToken()).toBe(SESSION_TEST_TOKEN);
    expect(currentPath()).toBe('/settings');
    expect(shownMessages()).toEqual([]);
    expect(getUnexpectedErrorReports(consoleError)).toHaveLength(reports);
  });

  it('explains a 401 until the person closes the message', async () => {
    const { answer, captured } = await startSignOutEverywhere(401);

    await answer();

    await waitFor(() =>
      expect(toastStore.getSnapshot()).toEqual([
        expect.objectContaining({
          message: SIGN_OUT_EVERYWHERE_REJECTED,
          variant: TOAST_VARIANTS.info,
          duration: 0
        })
      ])
    );
    expect(getStoredToken()).toBeNull();
    expect(captured.current.failure).toBeNull();
    expect(getUnexpectedErrorReports(consoleError)).toEqual([]);
  });

  it('leaves alone a session that is opened while leaving the page', async () => {
    const { answer, currentPath, router } =
      await startSignOutEverywhere(NO_CONTENT);
    router?.subscribe(() => setStoredToken(OTHER_SESSION_TEST_TOKEN));

    await answer();

    await waitFor(() => expect(currentPath()).toBe('/'));
    expect(getStoredToken()).toBe(OTHER_SESSION_TEST_TOKEN);
    expect(shownMessages()).toEqual([]);
  });

  it.each([NO_CONTENT, 401])(
    'leaves another session alone on a late %i',
    async (status) => {
      const { answer, captured, currentPath } =
        await startSignOutEverywhere(status);
      setStoredToken(OTHER_SESSION_TEST_TOKEN);

      await answer();

      await waitFor(() => expect(captured.current.isSigningOut).toBe(false));
      expect(getStoredToken()).toBe(OTHER_SESSION_TEST_TOKEN);
      expect(currentPath()).toBe('/settings');
      expect(shownMessages()).toEqual([]);
    }
  );

  it('explains a deletion without confirmation as well on a 401', async () => {
    const { answer } = await startSignOutEverywhere(401);
    rememberUnconfirmedDeletion(SESSION_TEST_TOKEN);

    await answer();

    await waitFor(() =>
      expect(shownMessages()).toEqual([
        DELETION_PROBABLY_REGISTERED,
        SIGN_OUT_EVERYWHERE_REJECTED
      ])
    );
  });
});
