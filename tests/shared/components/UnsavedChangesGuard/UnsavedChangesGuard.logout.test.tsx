import { act, render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import * as authServiceModule from '../../../../src/services/auth.service';
import { AuthProvider } from '../../../../src/shared/auth/AuthContext';
import { setStoredToken } from '../../../../src/shared/auth/session';
import { useAuth } from '../../../../src/shared/auth/useAuth';
import {
  UnsavedChangesGuard,
  type NavigationTransition
} from '../../../../src/shared/components/UnsavedChangesGuard/UnsavedChangesGuard';
import { SESSION_TEST_TOKEN } from '../../../fixtures/auth/authFixtures';

type ShouldBlock = (transition: NavigationTransition) => boolean;

function SignOutButton() {
  const { logout } = useAuth();
  return <button onClick={() => void logout()}>Sign out</button>;
}

function renderGuardedForm(shouldBlock?: ShouldBlock) {
  const router = createMemoryRouter(
    [
      {
        path: '/form',
        element: (
          <UnsavedChangesGuard
            when
            prompt="Unsaved changes"
            shouldBlock={shouldBlock}
          />
        )
      },
      { path: '/other', element: <p>Other page</p> }
    ],
    { initialEntries: ['/form'] }
  );
  render(
    <AuthProvider>
      <SignOutButton />
      <RouterProvider router={router} />
    </AuthProvider>
  );
  return router;
}

describe('UnsavedChangesGuard while signing out', () => {
  beforeEach(() => {
    setStoredToken(SESSION_TEST_TOKEN);
    vi.spyOn(authServiceModule, 'logout').mockReturnValue(
      new Promise(() => {})
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each([
    ['any change', undefined],
    ['a chosen transition', () => true]
  ])('lets the person go when it guards %s', async (_case, shouldBlock) => {
    const router = renderGuardedForm(shouldBlock);
    act(() => screen.getByRole('button', { name: 'Sign out' }).click());
    const unload = new Event('beforeunload', { cancelable: true });

    window.dispatchEvent(unload);
    await act(() => router.navigate('/other'));

    expect(unload.defaultPrevented).toBe(false);
    expect(screen.getByText('Other page')).toBeInTheDocument();
  });

  it('blocks while the session stays open', async () => {
    const router = renderGuardedForm();

    await act(() => router.navigate('/other'));

    expect(router.state.location.pathname).toBe('/form');
    expect(screen.getByText('Unsaved changes')).toBeInTheDocument();
  });
});
