import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import '../../src/i18n/messages/settings';
import SignOutEverywhere from '../../src/pages/settings/components/SignOutEverywhere/SignOutEverywhere';
import * as authServiceModule from '../../src/services/auth.service';
import { ApiError } from '../../src/shared/errors/ApiError';
import {
  SIGN_OUT_EVERYWHERE_ACTION,
  SIGN_OUT_EVERYWHERE_LOADING
} from '../fixtures/auth/signOutEverywhere';
import { expectNoAxeViolations } from '../test-utils/axe';
import { createDeferred } from '../test-utils/createDeferred';
import { renderWithProviders } from '../test-utils/renderWithProviders';
import { silenceConsoleError } from '../test-utils/unexpectedErrorReports';

async function pressAction() {
  await userEvent
    .setup()
    .click(screen.getByRole('button', { name: SIGN_OUT_EVERYWHERE_ACTION }));
}

describe.each(['light', 'dark'] as const)(
  'sign out everywhere a11y (%s)',
  (theme) => {
    afterEach(() => {
      vi.restoreAllMocks();
    });

    it('has no axe violations while the sessions are being closed', async () => {
      const answer = createDeferred<void>();
      vi.spyOn(authServiceModule, 'logoutAll').mockReturnValue(answer.promise);
      const { container } = renderWithProviders(<SignOutEverywhere />);

      await pressAction();

      expect(
        screen.getByRole('button', { name: SIGN_OUT_EVERYWHERE_LOADING })
      ).toBeInTheDocument();
      await expectNoAxeViolations(container, { theme });
      await act(async () => answer.resolve());
    });

    it('has no axe violations with the failure shown', async () => {
      silenceConsoleError();
      vi.spyOn(authServiceModule, 'logoutAll').mockRejectedValue(
        new ApiError('Failed', 500)
      );
      const { container } = renderWithProviders(<SignOutEverywhere />);

      await pressAction();

      expect(await screen.findByRole('alert')).toBeInTheDocument();
      await expectNoAxeViolations(container, { theme });
    });
  }
);
