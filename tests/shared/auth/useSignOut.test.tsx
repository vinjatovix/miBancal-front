import { act, render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import * as authServiceModule from '../../../src/services/auth.service';
import { AuthProvider } from '../../../src/shared/auth/AuthContext';
import {
  getStoredToken,
  setStoredToken
} from '../../../src/shared/auth/session';
import { useSignOut } from '../../../src/shared/auth/useSignOut';
import {
  OTHER_SESSION_TEST_TOKEN,
  SESSION_TEST_TOKEN
} from '../../fixtures/auth/authFixtures';
import { createDeferred } from '../../test-utils/createDeferred';

const onSignedOut = vi.fn();

function SignOutButton() {
  const { signOut } = useSignOut('sign-out-test', onSignedOut);
  return <button onClick={() => void signOut()}>Sign out</button>;
}

function startSignOut(path: string) {
  const answer = createDeferred<void>();
  const request = vi
    .spyOn(authServiceModule, 'logout')
    .mockReturnValue(answer.promise);
  const router = createMemoryRouter(
    [
      { path: '/', element: <p>Home</p> },
      { path: '/plants', element: <SignOutButton /> },
      { path: '/families', element: <p>Families</p> },
      { path: '/settings', element: <SignOutButton /> }
    ],
    { initialEntries: [path] }
  );
  render(
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>
  );
  const button = screen.getByRole('button', { name: 'Sign out' });
  const pressTwice = () =>
    act(() => {
      button.click();
      button.click();
    });
  pressTwice();
  return {
    router,
    request,
    pressTwice,
    confirm: () => act(async () => answer.resolve())
  };
}

describe('useSignOut', () => {
  beforeEach(() => {
    onSignedOut.mockClear();
    setStoredToken(SESSION_TEST_TOKEN);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each([
    ['a private page to the home page', '/settings', '/'],
    ['a public page to the same page', '/plants', '/plants']
  ])('goes from %s', async (_case, origin, destination) => {
    const { router, request, confirm } = startSignOut(origin);

    await confirm();

    expect(router.state.location.pathname).toBe(destination);
    expect(getStoredToken()).toBeNull();
    expect(request).toHaveBeenCalledOnce();
    expect(onSignedOut).toHaveBeenCalledOnce();
  });

  it('works again for the next session of the same page', async () => {
    const { request, pressTwice, confirm } = startSignOut('/plants');
    await confirm();
    setStoredToken(OTHER_SESSION_TEST_TOKEN);

    pressTwice();
    await confirm();

    expect(request).toHaveBeenCalledTimes(2);
  });

  it.each([
    ['stays on the public page', '/settings', '/families', '/families'],
    ['leaves the private page', '/plants', '/settings', '/']
  ])(
    '%s that the person opened during the wait',
    async (_case, origin, opened, destination) => {
      const { router, confirm } = startSignOut(origin);
      await act(() => router.navigate(opened));

      await confirm();

      expect(router.state.location.pathname).toBe(destination);
      expect(onSignedOut).toHaveBeenCalledOnce();
    }
  );
});
