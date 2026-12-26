import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { AuthProvider } from '../../../src/shared/auth/AuthContext';
import {
  getStoredToken,
  setStoredToken
} from '../../../src/shared/auth/session';
import { SESSION_SYNC_MESSAGES } from '../../../src/shared/auth/sessionSync';
import { useAuth } from '../../../src/shared/auth/useAuth';
import {
  OTHER_SESSION_TEST_TOKEN,
  RENEWED_SESSION_TEST_TOKEN
} from '../../fixtures/auth/authFixtures';
import { receiveFromOtherTab } from '../../test-utils/otherTab';

function renderAuth() {
  return renderHook(() => useAuth(), { wrapper: AuthProvider });
}

describe('AuthProvider: session renewed in another tab', () => {
  it('does not open a session that was closed', () => {
    const { result } = renderAuth();

    act(() =>
      receiveFromOtherTab({
        type: SESSION_SYNC_MESSAGES.refresh,
        token: RENEWED_SESSION_TEST_TOKEN
      })
    );

    expect(result.current.isAuthenticated).toBe(false);
    expect(getStoredToken()).toBeNull();
  });

  it('does not replace a different session', () => {
    setStoredToken(OTHER_SESSION_TEST_TOKEN);
    const { result } = renderAuth();

    act(() =>
      receiveFromOtherTab({
        type: SESSION_SYNC_MESSAGES.refresh,
        token: RENEWED_SESSION_TEST_TOKEN
      })
    );

    expect(result.current.session?.token).toBe(OTHER_SESSION_TEST_TOKEN);
    expect(getStoredToken()).toBe(OTHER_SESSION_TEST_TOKEN);
  });
});
