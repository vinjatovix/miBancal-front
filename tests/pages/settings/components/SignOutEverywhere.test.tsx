import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import '../../../../src/i18n/messages/settings';
import SignOutEverywhere from '../../../../src/pages/settings/components/SignOutEverywhere/SignOutEverywhere';
import * as authServiceModule from '../../../../src/services/auth.service';
import { getStoredToken } from '../../../../src/shared/auth/session';
import { ApiError } from '../../../../src/shared/errors/ApiError';
import { SESSION_TEST_TOKEN } from '../../../fixtures/auth/authFixtures';
import {
  SIGN_OUT_EVERYWHERE_ACTION,
  SIGN_OUT_EVERYWHERE_LOADING,
  SIGN_OUT_EVERYWHERE_NOTHING_CLOSED,
  SIGN_OUT_EVERYWHERE_UNCONFIRMED
} from '../../../fixtures/auth/signOutEverywhere';
import { createDeferred } from '../../../test-utils/createDeferred';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { silenceConsoleError } from '../../../test-utils/unexpectedErrorReports';

function renderAction() {
  renderWithProviders(<SignOutEverywhere />, {
    initialToken: SESSION_TEST_TOKEN
  });
  return screen.getByRole('button', { name: SIGN_OUT_EVERYWHERE_ACTION });
}

describe('SignOutEverywhere', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('tells which sessions it closes', () => {
    expect(renderAction()).toHaveAccessibleDescription(
      'Cierra todas tus sesiones a la vez, también la de este dispositivo. Úsalo si pierdes un móvil o si olvidaste salir en otro equipo.'
    );
  });

  it('announces the progress and ignores another press', async () => {
    const answer = createDeferred<void>();
    const request = vi
      .spyOn(authServiceModule, 'logoutAll')
      .mockReturnValue(answer.promise);
    const user = userEvent.setup();
    const button = renderAction();

    await user.click(button);
    await user.click(button);

    expect(button).toHaveTextContent(SIGN_OUT_EVERYWHERE_LOADING);
    expect(button).toHaveAttribute('aria-disabled', 'true');
    expect(button).toHaveFocus();
    expect(
      screen
        .getAllByRole('status')
        .some(({ textContent }) => textContent === SIGN_OUT_EVERYWHERE_LOADING)
    ).toBe(true);
    expect(request).toHaveBeenCalledOnce();
    await act(async () => answer.resolve());
  });

  it.each([
    [409, SIGN_OUT_EVERYWHERE_NOTHING_CLOSED],
    [500, SIGN_OUT_EVERYWHERE_UNCONFIRMED]
  ])(
    'shows the failure of a %i and allows a retry',
    async (status, message) => {
      silenceConsoleError();
      vi.spyOn(authServiceModule, 'logoutAll')
        .mockRejectedValueOnce(new ApiError('Failed', status))
        .mockResolvedValueOnce();
      const user = userEvent.setup();
      const button = renderAction();
      await user.click(button);
      expect(await screen.findByRole('alert')).toHaveTextContent(message);

      await user.click(button);

      await waitFor(() => expect(getStoredToken()).toBeNull());
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    }
  );
});
