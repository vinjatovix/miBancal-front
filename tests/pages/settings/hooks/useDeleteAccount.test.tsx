import { QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type React from 'react';
import { useNavigate } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { t } from '../../../../src/i18n/core/t';
import '../../../../src/i18n/messages/settings';
import { useDeleteAccount } from '../../../../src/pages/settings/hooks/useDeleteAccount';
import * as authServiceModule from '../../../../src/services/auth.service';
import { DELETION_FAILURES } from '../../../../src/pages/settings/utils/deletionFailure';
import { forgetUnconfirmedDeletion } from '../../../../src/pages/settings/utils/unconfirmedDeletion';
import { requestAccountDeletion } from '../../../../src/services/users.service';
import { AuthProvider } from '../../../../src/shared/auth/AuthContext';
import {
  clearStoredToken,
  getStoredToken,
  setStoredToken
} from '../../../../src/shared/auth/session';
import { ApiError } from '../../../../src/shared/errors/ApiError';
import { NetworkError } from '../../../../src/shared/errors/NetworkError';
import { toastStore } from '../../../../src/shared/toast/toastStore';
import {
  OTHER_SESSION_TEST_TOKEN,
  VALID_TEST_TOKEN
} from '../../../fixtures/auth/authFixtures';
import { holdAccountDeletion } from '../../../fixtures/users/accountDeletion';
import { createTestQueryClient } from '../../../test-utils/createTestQueryClient';
import {
  getUnexpectedErrorReports,
  silenceConsoleError
} from '../../../test-utils/unexpectedErrorReports';

vi.mock('react-router-dom', () => ({
  useNavigate: vi.fn()
}));

vi.mock('../../../../src/services/users.service', () => ({
  requestAccountDeletion: vi.fn()
}));

const mockedRequestAccountDeletion = vi.mocked(requestAccountDeletion);
const mockedUseNavigate = vi.mocked(useNavigate);

function renderDeleteAccountHook() {
  const queryClient = createTestQueryClient();
  return renderHook(() => useDeleteAccount(), {
    wrapper: ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={queryClient}>
        <AuthProvider>{children}</AuthProvider>
      </QueryClientProvider>
    )
  });
}

type DeleteAccountHookResult = ReturnType<
  typeof renderDeleteAccountHook
>['result'];

async function requestAndFail(result: DeleteAccountHookResult, error: unknown) {
  const pending = holdAccountDeletion(mockedRequestAccountDeletion);
  act(() => result.current.deleteAccount());
  await waitFor(() => expect(result.current.isDeleting).toBe(true));
  await act(async () => pending.reject(error));
  await waitFor(() => expect(result.current.isDeleting).toBe(false));
}

describe('useDeleteAccount', () => {
  const mockNavigate = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    toastStore.clearToasts();
    setStoredToken(VALID_TEST_TOKEN);
    mockedUseNavigate.mockReturnValue(mockNavigate);
    mockedRequestAccountDeletion.mockResolvedValue();
  });

  afterEach(() => {
    forgetUnconfirmedDeletion();
    clearStoredToken();
    vi.restoreAllMocks();
  });

  it('reports the deletion as in flight until the request settles', async () => {
    const pending = holdAccountDeletion(mockedRequestAccountDeletion);
    const { result } = renderDeleteAccountHook();
    expect(result.current.isDeleting).toBe(false);

    act(() => result.current.deleteAccount());
    await waitFor(() => expect(result.current.isDeleting).toBe(true));

    await act(async () => pending.resolve());
    await waitFor(() => expect(result.current.isDeleting).toBe(false));
  });

  it('ends the session, redirects to root and shows a persistent toast on success', async () => {
    const { result } = renderDeleteAccountHook();

    act(() => result.current.deleteAccount());

    await waitFor(() => expect(getStoredToken()).toBeNull());
    expect(mockNavigate).toHaveBeenCalledWith(
      '/',
      expect.objectContaining({ replace: true })
    );
    expect(toastStore.getSnapshot()).toEqual([
      expect.objectContaining({
        message: t('settings.delete_account.success_toast'),
        variant: 'success',
        duration: 0
      })
    ]);
  });

  it('still ends the session when the request succeeds after unmounting', async () => {
    const pending = holdAccountDeletion(mockedRequestAccountDeletion);
    const { result, unmount } = renderDeleteAccountHook();
    act(() => result.current.deleteAccount());
    await waitFor(() => expect(result.current.isDeleting).toBe(true));
    unmount();

    await act(async () => pending.resolve());

    await waitFor(() => expect(getStoredToken()).toBeNull());
    expect(mockNavigate).toHaveBeenCalledWith(
      '/',
      expect.objectContaining({ replace: true })
    );
  });

  it('does not ask the server to sign out of a deleted account', async () => {
    const logout = vi.spyOn(authServiceModule, 'logout');
    const { result } = renderDeleteAccountHook();

    act(() => result.current.deleteAccount());

    await waitFor(() => expect(getStoredToken()).toBeNull());
    expect(logout).not.toHaveBeenCalled();
  });

  it('leaves another session alone when the answer arrives late', async () => {
    const pending = holdAccountDeletion(mockedRequestAccountDeletion);
    const { result } = renderDeleteAccountHook();
    act(() => result.current.deleteAccount());
    await waitFor(() => expect(result.current.isDeleting).toBe(true));
    setStoredToken(OTHER_SESSION_TEST_TOKEN);

    await act(async () => pending.resolve());

    await waitFor(() => expect(result.current.isDeleting).toBe(false));
    expect(getStoredToken()).toBe(OTHER_SESSION_TEST_TOKEN);
    expect(mockNavigate).not.toHaveBeenCalled();
    expect(toastStore.getSnapshot()).toEqual([]);
  });

  it('leaves alone a session that is opened while leaving the page', async () => {
    mockNavigate.mockImplementationOnce(() =>
      setStoredToken(OTHER_SESSION_TEST_TOKEN)
    );
    const { result } = renderDeleteAccountHook();

    act(() => result.current.deleteAccount());

    await waitFor(() => expect(mockNavigate).toHaveBeenCalledOnce());
    await waitFor(() => expect(result.current.isDeleting).toBe(false));
    expect(getStoredToken()).toBe(OTHER_SESSION_TEST_TOKEN);
    expect(toastStore.getSnapshot()).toEqual([]);
  });

  it('ignores duplicate calls while in flight', async () => {
    holdAccountDeletion(mockedRequestAccountDeletion);
    const { result } = renderDeleteAccountHook();

    act(() => {
      result.current.deleteAccount();
      result.current.deleteAccount();
    });

    await waitFor(() => expect(result.current.isDeleting).toBe(true));
    expect(mockedRequestAccountDeletion).toHaveBeenCalledOnce();
  });

  describe('when the request fails', () => {
    beforeEach(() => {
      silenceConsoleError();
    });

    it.each([
      ['a server error', new ApiError('Internal Server Error', 500)],
      ['a network failure', new NetworkError(new TypeError('offline'))]
    ])('shows the error and keeps the session on %s', async (_, error) => {
      const { result } = renderDeleteAccountHook();

      await requestAndFail(result, error);

      expect(result.current.failure).toBe(DELETION_FAILURES.unconfirmed);
      expect(getStoredToken()).not.toBeNull();
      expect(mockNavigate).not.toHaveBeenCalled();
    });

    it('hides the error of a 401', async () => {
      const { result } = renderDeleteAccountHook();

      await requestAndFail(result, new ApiError('Unauthorized', 401));

      expect(result.current.failure).toBeNull();
    });

    it('hides the error when resetError is invoked', async () => {
      const { result } = renderDeleteAccountHook();
      await requestAndFail(result, new ApiError('Internal Server Error', 500));

      act(() => result.current.resetError());

      await waitFor(() => expect(result.current.failure).toBeNull());
    });

    it.each([
      ['a server error', new ApiError('Internal Server Error', 500), 1],
      ['a network failure', new NetworkError(new TypeError('offline')), 0],
      ['a 409', new ApiError('Conflict', 409), 0],
      ['a 401', new ApiError('Unauthorized', 401), 0]
    ])('reports %s only when unexpected', async (_, error, reports) => {
      const consoleError = silenceConsoleError();
      const { result } = renderDeleteAccountHook();

      await requestAndFail(result, error);

      expect(getUnexpectedErrorReports(consoleError)).toHaveLength(reports);
    });
  });
});
