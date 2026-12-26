import { act, screen, waitFor } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { getStoredToken, setStoredToken } from '../../src/shared/auth/session';
import { toastStore } from '../../src/shared/toast/toastStore';
import { USER_ROLES } from '../../src/types/auth';
import { createTestJwt, SESSION_ID } from '../fixtures/auth/authFixtures';
import { requestDeletion } from '../fixtures/users/deleteAccountDialog';
import { renderAppRoute } from '../test-utils/renderAppRoute';
import { unmountAndRestoreGlobals } from '../test-utils/restoreGlobals';
import {
  okResponse,
  stubFetchByRequest,
  stubFetchHeld
} from '../test-utils/stubFetch';

const EMPTY_PAGE = {
  data: [],
  pagination: { page: 1, limit: 25, totalPages: 0, totalItems: 0 }
};

function serveEmptyApp() {
  return stubFetchByRequest((url) => {
    if (url.endsWith('/auth/logout')) {
      return { ...okResponse(undefined), status: 204 };
    }
    if (url.endsWith('/users/me')) {
      return { ...okResponse(undefined), status: 202 };
    }
    return okResponse(EMPTY_PAGE);
  });
}

async function openPage(path: string, heading: string) {
  const router = renderAppRoute(path);
  const visitedPaths: string[] = [];
  router.subscribe(({ location }) => {
    if ((visitedPaths.at(-1) ?? path) !== location.pathname) {
      visitedPaths.push(location.pathname);
    }
  });
  await screen.findByRole('heading', { level: 1, name: heading });
  visitedPaths.length = 0;
  return { router, visitedPaths, user: userEvent.setup() };
}

async function pressSignOut(user: UserEvent) {
  await user.click(
    screen.getByRole('button', { name: 'Menú de cuenta y configuración' })
  );
  await user.click(screen.getByRole('menuitem', { name: 'Cerrar sesión' }));
}

describe('destination after signing out', () => {
  beforeEach(() => {
    toastStore.clearToasts();
    serveEmptyApp();
    setStoredToken(
      createTestJwt({
        sid: SESSION_ID,
        roles: [USER_ROLES.admin, USER_ROLES.user]
      })
    );
  });

  afterEach(unmountAndRestoreGlobals);

  it.each([
    ['/settings', 'Configuración de la cuenta'],
    ['/admin', 'Administración de usuarios'],
    ['/locations', 'Mis ubicaciones']
  ])(
    'goes from %s to the home page and never to the login page',
    async (path, heading) => {
      const { visitedPaths, user } = await openPage(path, heading);

      await pressSignOut(user);

      await waitFor(() => expect(getStoredToken()).toBeNull());
      expect(
        await screen.findByRole('heading', { level: 1, name: 'MiBancal' })
      ).toBeInTheDocument();
      expect(visitedPaths).toEqual(['/']);
    }
  );

  it('stays on a public page', async () => {
    const { router, visitedPaths, user } = await openPage('/plants', 'Plantas');

    await pressSignOut(user);

    await waitFor(() => expect(getStoredToken()).toBeNull());
    expect(router.state.location.pathname).toBe('/plants');
    expect(visitedPaths).toEqual([]);
  });

  it('goes to the home page when the account deletion is accepted', async () => {
    const { visitedPaths, user } = await openPage(
      '/settings',
      'Configuración de la cuenta'
    );

    await requestDeletion(user);

    await waitFor(() => expect(getStoredToken()).toBeNull());
    expect(
      await screen.findByRole('heading', { level: 1, name: 'MiBancal' })
    ).toBeInTheDocument();
    expect(visitedPaths).toEqual(['/']);
    expect(toastStore.getSnapshot()).toHaveLength(1);
  });

  it.each([['an account deletion', 202, requestDeletion]])(
    'leaves a form opened before the answer to %s',
    async (_case, status, sendRequest) => {
      const { releaseAll } = stubFetchHeld(() => ({
        ...okResponse(undefined),
        status
      }));
      const { router, visitedPaths, user } = await openPage(
        '/settings',
        'Configuración de la cuenta'
      );
      await sendRequest(user);
      await act(() => router.navigate('/anomalies/new'));
      await screen.findByRole('heading', { level: 1, name: 'Nueva anomalía' });
      await user.type(screen.getAllByRole('textbox')[0], 'Pulgón');

      await act(async () => releaseAll());

      await waitFor(() => expect(getStoredToken()).toBeNull());
      expect(
        await screen.findByRole('heading', { level: 1, name: 'MiBancal' })
      ).toBeInTheDocument();
      expect(visitedPaths).toEqual(['/anomalies/new', '/']);
    }
  );

  it('leaves a form with changes without asking', async () => {
    const { visitedPaths, user } = await openPage(
      '/anomalies/new',
      'Nueva anomalía'
    );
    await user.type(screen.getAllByRole('textbox')[0], 'Pulgón');

    await pressSignOut(user);

    await waitFor(() => expect(getStoredToken()).toBeNull());
    expect(visitedPaths).toEqual(['/']);
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  });
});
