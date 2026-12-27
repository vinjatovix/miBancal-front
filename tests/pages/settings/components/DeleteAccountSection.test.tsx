import { act, screen, waitFor } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { useNavigate } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { t } from '../../../../src/i18n/core/t';
import '../../../../src/i18n/messages/settings';
import DeleteAccountSection from '../../../../src/pages/settings/components/DeleteAccountSection/DeleteAccountSection';
import { forgetUnconfirmedDeletion } from '../../../../src/pages/settings/utils/unconfirmedDeletion';
import { requestAccountDeletion } from '../../../../src/services/users.service';
import {
  clearStoredToken,
  getStoredToken
} from '../../../../src/shared/auth/session';
import { ApiError } from '../../../../src/shared/errors/ApiError';
import { toastStore } from '../../../../src/shared/toast/toastStore';
import { VALID_TEST_TOKEN } from '../../../fixtures/auth/authFixtures';
import {
  DELETION_NOT_REGISTERED,
  DELETION_UNCONFIRMED,
  holdAccountDeletion
} from '../../../fixtures/users/accountDeletion';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { silenceConsoleError } from '../../../test-utils/unexpectedErrorReports';

vi.mock('react-router-dom', async (importOriginal) => ({
  ...(await importOriginal<typeof import('react-router-dom')>()),
  useNavigate: vi.fn()
}));

vi.mock('../../../../src/services/users.service', () => ({
  requestAccountDeletion: vi.fn()
}));

const mockedRequestAccountDeletion = vi.mocked(requestAccountDeletion);
const mockedUseNavigate = vi.mocked(useNavigate);

function activatorButton() {
  return screen.getByRole('button', {
    name: t('settings.delete_account.action')
  });
}

function confirmationInput() {
  return screen.getByLabelText(
    t('settings.delete_account.confirm_input_label')
  );
}

function confirmButton() {
  return screen.getByRole('button', {
    name: t('settings.delete_account.confirm_button')
  });
}

async function openAndConfirm(user: UserEvent) {
  await user.click(activatorButton());
  await user.type(confirmationInput(), 'ELIMINAR');
  await user.click(confirmButton());
}

describe('DeleteAccountSection', () => {
  const mockNavigate = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    mockedUseNavigate.mockReturnValue(mockNavigate);
    mockedRequestAccountDeletion.mockResolvedValue();
  });

  afterEach(() => {
    forgetUnconfirmedDeletion();
    clearStoredToken();
    vi.restoreAllMocks();
  });

  it('renders danger section with heading, descriptions, and activator button', () => {
    renderWithProviders(<DeleteAccountSection />);

    expect(
      screen.getByRole('heading', {
        level: 2,
        name: t('settings.delete_account.section')
      })
    ).toBeInTheDocument();
    expect(
      screen.getByText(t('settings.delete_account.description'))
    ).toBeInTheDocument();
    expect(
      screen.getByText(t('settings.delete_account.session_notice'))
    ).toBeInTheDocument();
    expect(activatorButton()).toBeEnabled();
  });

  it('opens an accessible modal described by its warning', async () => {
    const user = userEvent.setup();
    renderWithProviders(<DeleteAccountSection />);

    await user.click(activatorButton());

    expect(
      screen.getByRole('dialog', {
        name: t('settings.delete_account.modal_title'),
        description: t('settings.delete_account.modal_warning')
      })
    ).toBeInTheDocument();
    expect(
      screen.getByText(t('settings.delete_account.confirm_instruction'))
    ).toBeInTheDocument();
  });

  it('focuses the confirmation input when the modal opens', async () => {
    const user = userEvent.setup();
    renderWithProviders(<DeleteAccountSection />);

    await user.click(activatorButton());

    expect(confirmationInput()).toHaveFocus();
  });

  it('closes modal and restores focus without sending requests when cancelled', async () => {
    const user = userEvent.setup();
    renderWithProviders(<DeleteAccountSection />);
    await user.click(activatorButton());

    await user.click(
      screen.getByRole('button', {
        name: t('settings.delete_account.cancel_button')
      })
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(mockedRequestAccountDeletion).not.toHaveBeenCalled();
    expect(activatorButton()).toHaveFocus();
  });

  it('closes modal on Escape key press when not deleting', async () => {
    const user = userEvent.setup();
    renderWithProviders(<DeleteAccountSection />);
    await user.click(activatorButton());

    await user.keyboard('{Escape}');

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(mockedRequestAccountDeletion).not.toHaveBeenCalled();
    expect(activatorButton()).toHaveFocus();
  });

  it('keeps confirmation button disabled before anything is typed', async () => {
    const user = userEvent.setup();
    renderWithProviders(<DeleteAccountSection />);

    await user.click(activatorButton());

    expect(confirmButton()).toBeDisabled();
  });

  it.each([
    ['lowercase', 'eliminar'],
    ['incomplete', 'ELIMIN'],
    ['different word', 'BORRAR']
  ])('keeps confirmation button disabled when input is %s', async (_, text) => {
    const user = userEvent.setup();
    renderWithProviders(<DeleteAccountSection />);
    await user.click(activatorButton());

    await user.type(confirmationInput(), text);

    expect(confirmButton()).toBeDisabled();
  });

  it.each([
    ['exact word', 'ELIMINAR'],
    ['word with surrounding whitespace', '  ELIMINAR  ']
  ])('enables confirm button when input is %s', async (_, text) => {
    const user = userEvent.setup();
    renderWithProviders(<DeleteAccountSection />);
    await user.click(activatorButton());

    await user.type(confirmationInput(), text);

    expect(confirmButton()).toBeEnabled();
  });

  it('shows the busy state and locks the modal while the request is in flight', async () => {
    holdAccountDeletion(mockedRequestAccountDeletion);
    const user = userEvent.setup();
    renderWithProviders(<DeleteAccountSection />);

    await openAndConfirm(user);

    expect(mockedRequestAccountDeletion).toHaveBeenCalledOnce();
    const loadingButton = screen.getByRole('button', {
      name: t('settings.delete_account.confirm_loading')
    });
    expect(loadingButton).toBeDisabled();
    expect(loadingButton).toHaveAttribute('aria-busy', 'true');
    expect(
      screen.getByRole('button', {
        name: t('settings.delete_account.cancel_button')
      })
    ).toBeDisabled();
  });

  it('ends the session, redirects and shows the persistent toast on success', async () => {
    const user = userEvent.setup();
    renderWithProviders(<DeleteAccountSection />, {
      initialToken: VALID_TEST_TOKEN
    });

    await openAndConfirm(user);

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

  it('does not close modal on Escape key press while deletion is in flight', async () => {
    const pending = holdAccountDeletion(mockedRequestAccountDeletion);
    const user = userEvent.setup();
    renderWithProviders(<DeleteAccountSection />);
    await openAndConfirm(user);

    await user.keyboard('{Escape}');

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await act(async () => pending.resolve());
  });

  describe('when the request fails', () => {
    beforeEach(() => {
      silenceConsoleError();
      mockedRequestAccountDeletion.mockRejectedValueOnce(
        new ApiError('Internal Server Error', 500)
      );
    });

    it.each([
      [500, DELETION_UNCONFIRMED],
      [429, DELETION_UNCONFIRMED],
      [409, DELETION_NOT_REGISTERED]
    ])(
      'keeps the modal open and the session alive on a %i',
      async (status, message) => {
        mockedRequestAccountDeletion
          .mockReset()
          .mockRejectedValueOnce(new ApiError('Failed', status));
        const user = userEvent.setup();
        renderWithProviders(<DeleteAccountSection />, {
          initialToken: VALID_TEST_TOKEN
        });

        await openAndConfirm(user);

        expect(await screen.findByRole('alert')).toHaveTextContent(message);
        expect(screen.getByRole('dialog')).toBeInTheDocument();
        expect(confirmButton()).toBeEnabled();
        expect(getStoredToken()).not.toBeNull();
      }
    );

    it('lets the user retry from the same modal', async () => {
      const user = userEvent.setup();
      renderWithProviders(<DeleteAccountSection />, {
        initialToken: VALID_TEST_TOKEN
      });
      await openAndConfirm(user);
      await screen.findByRole('alert');

      await user.click(confirmButton());

      await waitFor(() => expect(getStoredToken()).toBeNull());
      expect(mockedRequestAccountDeletion).toHaveBeenCalledTimes(2);
    });

    it('hides the alert as soon as the user edits the confirmation', async () => {
      const user = userEvent.setup();
      renderWithProviders(<DeleteAccountSection />);
      await openAndConfirm(user);
      await screen.findByRole('alert');

      await user.type(confirmationInput(), 'X');

      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });

    it('reopens a clean modal after closing it', async () => {
      const user = userEvent.setup();
      renderWithProviders(<DeleteAccountSection />);
      await openAndConfirm(user);
      await screen.findByRole('alert');
      await user.click(
        screen.getByRole('button', {
          name: t('settings.delete_account.cancel_button')
        })
      );

      await user.click(activatorButton());

      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
      expect(confirmationInput()).toHaveValue('');
      expect(confirmButton()).toBeDisabled();
    });
  });
});
