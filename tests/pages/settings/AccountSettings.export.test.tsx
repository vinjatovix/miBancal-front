import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import '../../../src/i18n/messages/settings';
import AccountSettings from '../../../src/pages/settings/AccountSettings';
import { exportPersonalData } from '../../../src/services/users.service';
import {
  confirmDeletionButton,
  deletionDialog,
  openDeletionDialog,
  typeConfirmation
} from '../../fixtures/users/deleteAccountDialog';
import {
  holdPersonalDataExport,
  PERSONAL_DATA_EXPORT_FILE
} from '../../fixtures/users/personalDataExport';
import { renderWithProviders } from '../../test-utils/renderWithProviders';
import {
  stubBlobDownload,
  type BlobDownloadStub
} from '../../test-utils/stubBlobDownload';

vi.mock('../../../src/services/users.service', () => ({
  exportPersonalData: vi.fn(),
  requestAccountDeletion: vi.fn()
}));

describe('AccountSettings with a copy in progress', () => {
  let download: BlobDownloadStub;

  beforeEach(() => {
    download = stubBlobDownload();
  });

  afterEach(() => {
    download.restore();
    vi.restoreAllMocks();
  });

  it('blocks the dialog until the copy of the data section is ready', async () => {
    const pending = holdPersonalDataExport(vi.mocked(exportPersonalData));
    const user = userEvent.setup();
    renderWithProviders(<AccountSettings />);
    const section = within(screen.getByRole('region', { name: 'Tus datos' }));
    await user.click(
      section.getByRole('button', { name: 'Descargar mis datos' })
    );
    await openDeletionDialog(user);
    await typeConfirmation(user);

    const preparingButton = deletionDialog().getByRole('button', {
      name: 'Preparando tu copia…'
    });
    await user.click(preparingButton);

    expect(preparingButton).toHaveAttribute('aria-disabled', 'true');
    expect(confirmDeletionButton()).toBeDisabled();
    expect(exportPersonalData).toHaveBeenCalledOnce();
    await act(async () => pending.resolve(PERSONAL_DATA_EXPORT_FILE));
    await waitFor(() => expect(confirmDeletionButton()).toBeEnabled());
    expect(preparingButton).toHaveTextContent('Descargar mis datos');
  });
});
