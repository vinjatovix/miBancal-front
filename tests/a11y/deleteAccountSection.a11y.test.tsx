import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { t } from '../../src/i18n/core/t';
import '../../src/i18n/messages/settings';
import DeleteAccountSection from '../../src/pages/settings/components/DeleteAccountSection/DeleteAccountSection';
import { requestAccountDeletion } from '../../src/services/users.service';
import { ApiError } from '../../src/shared/errors/ApiError';
import { holdAccountDeletion } from '../fixtures/users/accountDeletion';
import { expectNoAxeViolations } from '../test-utils/axe';
import { renderWithProviders } from '../test-utils/renderWithProviders';
import { silenceConsoleError } from '../test-utils/unexpectedErrorReports';

vi.mock('../../src/services/users.service', () => ({
  requestAccountDeletion: vi.fn()
}));

const mockedRequestAccountDeletion = vi.mocked(requestAccountDeletion);

describe('delete account section a11y', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockedRequestAccountDeletion.mockResolvedValue();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each(['light', 'dark'] as const)(
    'has no axe violations while idle (%s)',
    async (theme) => {
      const { container } = renderWithProviders(<DeleteAccountSection />);

      expect(
        screen.getByRole('button', {
          name: t('settings.delete_account.action')
        })
      ).toBeInTheDocument();
      await expectNoAxeViolations(container, { theme });
    }
  );

  it.each(['light', 'dark'] as const)(
    'has no axe violations with modal open (%s)',
    async (theme) => {
      const user = userEvent.setup();
      const { container } = renderWithProviders(<DeleteAccountSection />);

      await user.click(
        screen.getByRole('button', {
          name: t('settings.delete_account.action')
        })
      );

      expect(
        screen.getByRole('dialog', {
          name: t('settings.delete_account.modal_title')
        })
      ).toBeInTheDocument();
      await expectNoAxeViolations(container, { theme });
    }
  );

  it.each(['light', 'dark'] as const)(
    'has no axe violations while deletion is in flight (%s)',
    async (theme) => {
      const pending = holdAccountDeletion(mockedRequestAccountDeletion);
      const user = userEvent.setup();
      const { container } = renderWithProviders(<DeleteAccountSection />);

      await user.click(
        screen.getByRole('button', {
          name: t('settings.delete_account.action')
        })
      );
      await user.type(
        screen.getByLabelText(t('settings.delete_account.confirm_input_label')),
        'ELIMINAR'
      );
      await user.click(
        screen.getByRole('button', {
          name: t('settings.delete_account.confirm_button')
        })
      );

      expect(
        screen.getByRole('button', {
          name: t('settings.delete_account.confirm_loading')
        })
      ).toBeDisabled();
      await expectNoAxeViolations(container, { theme });

      await act(async () => pending.resolve());
    }
  );

  it.each(['light', 'dark'] as const)(
    'has no axe violations when an error is displayed (%s)',
    async (theme) => {
      silenceConsoleError();
      mockedRequestAccountDeletion.mockRejectedValueOnce(
        new ApiError('Deletion failed', 500)
      );
      const user = userEvent.setup();
      const { container } = renderWithProviders(<DeleteAccountSection />);

      await user.click(
        screen.getByRole('button', {
          name: t('settings.delete_account.action')
        })
      );
      await user.type(
        screen.getByLabelText(t('settings.delete_account.confirm_input_label')),
        'ELIMINAR'
      );
      await user.click(
        screen.getByRole('button', {
          name: t('settings.delete_account.confirm_button')
        })
      );

      expect(await screen.findByRole('alert')).toBeInTheDocument();
      await expectNoAxeViolations(container, { theme });
    }
  );
});
