import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { forgetUnconfirmedDeletion } from '../../src/pages/settings/utils/unconfirmedDeletion';
import { setStoredToken } from '../../src/shared/auth/session';
import { SESSION_SYNC_MESSAGES } from '../../src/shared/auth/sessionSync';
import { toastStore } from '../../src/shared/toast/toastStore';
import { SESSION_TEST_TOKEN } from '../fixtures/auth/authFixtures';
import {
  DELETION_MAYBE_REGISTERED,
  DELETION_PROBABLY_REGISTERED,
  DELETION_UNCONFIRMED
} from '../fixtures/users/accountDeletion';
import {
  deletionDialog,
  requestDeletion
} from '../fixtures/users/deleteAccountDialog';
import { receiveFromOtherTab } from '../test-utils/otherTab';
import { renderAppRoute } from '../test-utils/renderAppRoute';
import { unmountAndRestoreGlobals } from '../test-utils/restoreGlobals';
import { errorResponse, stubFetchByRequest } from '../test-utils/stubFetch';
import { silenceConsoleError } from '../test-utils/unexpectedErrorReports';

type AppRouter = ReturnType<typeof renderAppRoute>;

const OTHER_WARNING = 'Otro aviso';

async function failToSignIn() {
  const user = userEvent.setup();
  await user.type(
    await screen.findByLabelText(/correo electrónico/i),
    'hortelano@example.com'
  );
  await user.type(screen.getByLabelText('Contraseña'), 'Password1!');
  await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }));
}

async function requestDeletionWithoutConfirmation() {
  const user = userEvent.setup();
  const router = renderAppRoute('/settings');
  await screen.findByRole('heading', {
    level: 1,
    name: 'Configuración de la cuenta'
  });
  await requestDeletion(user);
  await deletionDialog().findByText(DELETION_UNCONFIRMED);
  await user.keyboard('{Escape}');
  return router;
}

describe('an account deletion without confirmation', () => {
  beforeEach(() => {
    silenceConsoleError();
    toastStore.clearToasts();
    setStoredToken(SESSION_TEST_TOKEN);
    stubFetchByRequest((_url, init) =>
      init?.method === 'DELETE'
        ? errorResponse(500, { message: 'Failed' })
        : errorResponse(401, { message: 'Unauthorized' })
    );
  });

  afterEach(() => {
    forgetUnconfirmedDeletion();
    unmountAndRestoreGlobals();
    vi.restoreAllMocks();
  });

  it('is explained when another tab closes the session', async () => {
    const router = await requestDeletionWithoutConfirmation();

    act(() => receiveFromOtherTab({ type: SESSION_SYNC_MESSAGES.logout }));

    await waitFor(() => expect(router.state.location.pathname).toBe('/login'));
    expect(
      await screen.findByText('La sesión se ha cerrado en otra pestaña')
    ).toBeInTheDocument();
    expect(screen.getByText(DELETION_MAYBE_REGISTERED)).toBeInTheDocument();
  });

  it.each([
    [
      'another page finds the session closed',
      DELETION_PROBABLY_REGISTERED,
      (router: AppRouter) => router.navigate('/locations')
    ],
    [
      'another tab closes the session',
      DELETION_MAYBE_REGISTERED,
      async () => receiveFromOtherTab({ type: SESSION_SYNC_MESSAGES.logout })
    ]
  ])(
    'stays explained after a failed sign-in when %s',
    async (_case, explanation, endSession) => {
      const router = await requestDeletionWithoutConfirmation();
      await act(() => endSession(router));
      await screen.findByText(explanation);
      act(() => {
        toastStore.addToast({ message: OTHER_WARNING });
      });

      await failToSignIn();

      expect(
        await screen.findByText('Credenciales no válidas')
      ).toBeInTheDocument();
      expect(screen.getByText(explanation)).toBeInTheDocument();
      expect(screen.queryByText(OTHER_WARNING)).not.toBeInTheDocument();
    }
  );
});
