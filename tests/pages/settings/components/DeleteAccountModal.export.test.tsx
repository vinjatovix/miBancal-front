import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import '../../../../src/i18n/messages/settings';
import DeleteAccountSection from '../../../../src/pages/settings/components/DeleteAccountSection/DeleteAccountSection';
import {
  exportPersonalData,
  requestAccountDeletion
} from '../../../../src/services/users.service';
import { ApiError } from '../../../../src/shared/errors/ApiError';
import { SESSION_TEST_TOKEN } from '../../../fixtures/auth/authFixtures';
import { holdAccountDeletion } from '../../../fixtures/users/accountDeletion';
import {
  confirmationInput,
  confirmDeletionButton,
  deletionDialog,
  openDeletionDialog,
  requestDeletion,
  typeConfirmation
} from '../../../fixtures/users/deleteAccountDialog';
import {
  holdPersonalDataExport,
  PERSONAL_DATA_EXPORT_FILE
} from '../../../fixtures/users/personalDataExport';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import {
  stubBlobDownload,
  type BlobDownloadStub
} from '../../../test-utils/stubBlobDownload';
import { silenceConsoleError } from '../../../test-utils/unexpectedErrorReports';

vi.mock('../../../../src/services/users.service', () => ({
  exportPersonalData: vi.fn(),
  requestAccountDeletion: vi.fn()
}));

const mockedExportPersonalData = vi.mocked(exportPersonalData);
const mockedRequestAccountDeletion = vi.mocked(requestAccountDeletion);

const NOTICE =
  'Si quieres una copia de tus datos, descárgala ahora. Después de borrar la cuenta ya no podrás.';
const SUCCESS = 'Tu copia se está descargando.';

function downloadButton() {
  return deletionDialog().getByRole('button', { name: 'Descargar mis datos' });
}

function rejectWhenAborted(signal: AbortSignal) {
  return new Promise<never>((_resolve, reject) => {
    signal.addEventListener('abort', () =>
      reject(new DOMException('Aborted', 'AbortError'))
    );
  });
}

async function openWithConfirmation() {
  const user = userEvent.setup();
  renderWithProviders(<DeleteAccountSection />, {
    initialToken: SESSION_TEST_TOKEN
  });
  await openDeletionDialog(user);
  await typeConfirmation(user);
  return user;
}

describe('DeleteAccountModal: copy of the data', () => {
  let download: BlobDownloadStub;

  beforeEach(() => {
    vi.clearAllMocks();
    download = stubBlobDownload();
    mockedExportPersonalData.mockResolvedValue(PERSONAL_DATA_EXPORT_FILE);
  });

  afterEach(() => {
    download.restore();
    vi.restoreAllMocks();
  });

  it('offers the copy before the confirmation and focuses the field', async () => {
    const user = userEvent.setup();
    renderWithProviders(<DeleteAccountSection />);

    await openDeletionDialog(user);

    const notice = screen.getByText(NOTICE);
    const { DOCUMENT_POSITION_FOLLOWING } = Node;
    expect(notice.compareDocumentPosition(downloadButton())).toBe(
      DOCUMENT_POSITION_FOLLOWING
    );
    expect(downloadButton().compareDocumentPosition(confirmationInput())).toBe(
      DOCUMENT_POSITION_FOLLOWING
    );
    expect(confirmationInput()).toHaveFocus();
  });

  it('blocks the deletion until the copy is ready', async () => {
    const pending = holdPersonalDataExport(mockedExportPersonalData);
    const user = await openWithConfirmation();
    expect(confirmDeletionButton()).toBeEnabled();

    await user.click(downloadButton());

    expect(confirmDeletionButton()).toBeDisabled();
    expect(
      deletionDialog().getByRole('button', { name: 'Preparando tu copia…' })
    ).toBeInTheDocument();
    await act(async () => pending.resolve(PERSONAL_DATA_EXPORT_FILE));
    expect(await deletionDialog().findByText(SUCCESS)).toBeInTheDocument();
    expect(download.clickedAnchors).toHaveLength(1);
    expect(confirmationInput()).toHaveValue('ELIMINAR');
    expect(confirmDeletionButton()).toBeEnabled();
  });

  it('allows the deletion after the copy fails', async () => {
    silenceConsoleError();
    const user = await openWithConfirmation();
    await user.click(downloadButton());
    await deletionDialog().findByText(SUCCESS);
    mockedExportPersonalData.mockRejectedValueOnce(
      new ApiError('Export failed', 500)
    );

    await user.click(downloadButton());

    expect(await deletionDialog().findByRole('alert')).toHaveTextContent(
      'No hemos podido preparar tu copia. Inténtalo de nuevo.'
    );
    expect(deletionDialog().queryByText(SUCCESS)).not.toBeInTheDocument();
    expect(confirmationInput()).toHaveValue('ELIMINAR');
    expect(confirmDeletionButton()).toBeEnabled();
  });

  it('blocks the copy while the deletion is in flight', async () => {
    const pending = holdAccountDeletion(mockedRequestAccountDeletion);
    const user = userEvent.setup();
    renderWithProviders(<DeleteAccountSection />);

    await requestDeletion(user);

    expect(downloadButton()).toBeDisabled();
    await act(async () => pending.resolve());
  });

  it('cancels the copy when the dialog closes', async () => {
    mockedExportPersonalData.mockImplementationOnce((signal) =>
      rejectWhenAborted(signal as AbortSignal)
    );
    const user = await openWithConfirmation();
    await user.click(downloadButton());

    await user.keyboard('{Escape}');

    await openDeletionDialog(user);
    await typeConfirmation(user);
    await waitFor(() => expect(confirmDeletionButton()).toBeEnabled());
    expect(downloadButton()).not.toHaveAttribute('aria-disabled');
    expect(deletionDialog().queryByRole('alert')).not.toBeInTheDocument();
    expect(download.clickedAnchors).toHaveLength(0);
  });
});
