import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import '../../src/i18n/messages/settings';
import AccountSettings from '../../src/pages/settings/AccountSettings';
import * as authServiceModule from '../../src/services/auth.service';
import type { UpdatePasswordResponse } from '../../src/types/auth';
import { SESSION_TEST_TOKEN } from '../fixtures/auth/authFixtures';
import {
  CHANGE_PASSWORD_LOADING,
  changePasswordButton,
  submitPasswordChange
} from '../fixtures/auth/passwordForm';
import { expectNoAxeViolations } from '../test-utils/axe';
import { createDeferred } from '../test-utils/createDeferred';
import { renderWithProviders } from '../test-utils/renderWithProviders';

describe.each(['light', 'dark'] as const)(
  'change of password a11y (%s)',
  (theme) => {
    afterEach(() => {
      vi.restoreAllMocks();
    });

    it('has no axe violations while idle', async () => {
      const { container } = renderWithProviders(<AccountSettings />, {
        initialToken: SESSION_TEST_TOKEN
      });

      expect(changePasswordButton()).toBeEnabled();
      await expectNoAxeViolations(container, { theme });
    });

    it('has no axe violations while the change is being sent', async () => {
      const answer = createDeferred<UpdatePasswordResponse>();
      vi.spyOn(authServiceModule, 'updatePassword').mockReturnValue(
        answer.promise
      );
      const { container } = renderWithProviders(<AccountSettings />, {
        initialToken: SESSION_TEST_TOKEN
      });

      await submitPasswordChange(userEvent.setup());

      expect(
        screen.getByRole('button', { name: CHANGE_PASSWORD_LOADING })
      ).toBeDisabled();
      await expectNoAxeViolations(container, { theme });
      await act(async () => answer.resolve({ message: 'Password updated' }));
    });
  }
);
