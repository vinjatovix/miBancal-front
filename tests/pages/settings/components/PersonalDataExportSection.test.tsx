import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { t } from '../../../../src/i18n/core/t';
import '../../../../src/i18n/messages/settings';
import PersonalDataExportSection from '../../../../src/pages/settings/components/PersonalDataExportSection/PersonalDataExportSection';
import { exportPersonalData } from '../../../../src/services/users.service';
import { ApiError } from '../../../../src/shared/errors/ApiError';
import { NetworkError } from '../../../../src/shared/errors/NetworkError';
import { UnexpectedResponseBodyError } from '../../../../src/shared/errors/UnexpectedResponseBodyError';
import { toastStore } from '../../../../src/shared/toast/toastStore';
import {
  PERSONAL_DATA_EXPORT_FILE,
  holdPersonalDataExport
} from '../../../fixtures/users/personalDataExport';
import {
  stubBlobDownload,
  type BlobDownloadStub
} from '../../../test-utils/stubBlobDownload';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { silenceConsoleError } from '../../../test-utils/unexpectedErrorReports';

vi.mock('../../../../src/services/users.service', () => ({
  exportPersonalData: vi.fn()
}));

const mockedExportPersonalData = vi.mocked(exportPersonalData);

function getDownloadButton() {
  return screen.getByRole('button', {
    name: t('settings.data_export.action')
  });
}

describe('PersonalDataExportSection', () => {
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

  it('renders the section with heading, description and download button', () => {
    renderWithProviders(<PersonalDataExportSection />);

    expect(
      screen.getByRole('region', { name: t('settings.data_export.section') })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', {
        level: 2,
        name: t('settings.data_export.section')
      })
    ).toBeInTheDocument();
    expect(
      screen.getByText(new RegExp(t('settings.data_export.description')))
    ).toBeInTheDocument();
    expect(
      screen.getByText(t('settings.data_export.excluded'))
    ).toBeInTheDocument();
    expect(getDownloadButton()).toBeEnabled();
  });

  it.each(['cuaderno de cultivo', 'lotes de semilla', 'invernaderos'])(
    'names the %s among what the copy holds',
    (data) => {
      renderWithProviders(<PersonalDataExportSection />);

      expect(
        screen.getByText(new RegExp(t('settings.data_export.description')))
      ).toHaveTextContent(data);
    }
  );

  it('names invitations among what the copy holds', () => {
    renderWithProviders(<PersonalDataExportSection />);

    expect(
      screen.getByText(new RegExp(t('settings.data_export.sharing')))
    ).toBeInTheDocument();
  });

  it('shows the preparing state immediately', async () => {
    const pending = holdPersonalDataExport(mockedExportPersonalData);
    const user = userEvent.setup();
    renderWithProviders(<PersonalDataExportSection />);
    const button = getDownloadButton();

    await user.click(button);

    expect(button).toHaveTextContent(t('settings.data_export.preparing'));
    expect(button).toHaveAttribute('aria-busy', 'true');
    expect(button).toHaveAttribute('aria-disabled', 'true');
    expect(button).toHaveFocus();
    expect(
      screen.getByText(t('settings.data_export.preparing_status')).tagName
    ).toBe('OUTPUT');
    await act(async () => pending.resolve(PERSONAL_DATA_EXPORT_FILE));
  });

  it('keeps the preparing label as the only button name once the spinner shows', async () => {
    const pending = holdPersonalDataExport(mockedExportPersonalData);
    const user = userEvent.setup();
    renderWithProviders(<PersonalDataExportSection />);
    const button = getDownloadButton();

    await user.click(button);
    await waitFor(() =>
      expect(button.querySelector('.spinner__ring')).not.toBeNull()
    );

    expect(button).toHaveAccessibleName(t('settings.data_export.preparing'));
    expect(screen.getAllByRole('status')).toHaveLength(1);
    await act(async () => pending.resolve(PERSONAL_DATA_EXPORT_FILE));
  });

  it('ignores repeated clicks while preparing', async () => {
    const pending = holdPersonalDataExport(mockedExportPersonalData);
    const user = userEvent.setup();
    renderWithProviders(<PersonalDataExportSection />);
    const button = getDownloadButton();
    await user.click(button);

    await user.click(button);
    await user.click(button);
    await user.keyboard('{Enter}');

    expect(mockedExportPersonalData).toHaveBeenCalledOnce();

    await act(async () => pending.resolve(PERSONAL_DATA_EXPORT_FILE));
    await waitFor(() =>
      expect(button).toHaveTextContent(t('settings.data_export.action'))
    );
  });

  it('downloads the blob with the server file name and shows a success toast', async () => {
    const user = userEvent.setup();
    renderWithProviders(<PersonalDataExportSection />);

    await user.click(getDownloadButton());

    expect(
      await screen.findByText(t('settings.data_export.success'))
    ).toBeInTheDocument();
    expect(download.createObjectURL).toHaveBeenCalledExactlyOnceWith(
      PERSONAL_DATA_EXPORT_FILE.blob
    );
    expect(download.clickedAnchors[0]?.download).toBe(
      PERSONAL_DATA_EXPORT_FILE.fileName
    );
    expect(getDownloadButton()).not.toHaveAttribute('aria-busy', 'true');
  });

  it('does not download nor toast when unmounted before the response', async () => {
    const pending = holdPersonalDataExport(mockedExportPersonalData);
    const user = userEvent.setup();
    const { unmount } = renderWithProviders(<PersonalDataExportSection />);

    await user.click(getDownloadButton());
    unmount();
    await act(async () => pending.resolve(PERSONAL_DATA_EXPORT_FILE));

    expect(download.createObjectURL).not.toHaveBeenCalled();
    expect(toastStore.getSnapshot()).toHaveLength(0);
  });

  it.each([
    ['server error', new ApiError('Export failed', 500)],
    ['network error', new NetworkError(new TypeError('Failed to fetch'))],
    ['invalid body', new UnexpectedResponseBodyError()]
  ])('shows an inline alert on %s without downloading', async (_, error) => {
    silenceConsoleError();
    mockedExportPersonalData.mockRejectedValueOnce(error);
    const user = userEvent.setup();
    renderWithProviders(<PersonalDataExportSection />);

    await user.click(getDownloadButton());

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(t('settings.data_export.error'));
    const button = getDownloadButton();
    expect(button).not.toHaveAttribute('aria-disabled', 'true');
    expect(button).toHaveAttribute('aria-describedby', alert.id);
    expect(download.createObjectURL).not.toHaveBeenCalled();
  });

  it('clears the alert on retry and downloads on success', async () => {
    silenceConsoleError();
    mockedExportPersonalData.mockRejectedValueOnce(
      new ApiError('Export failed', 500)
    );
    const user = userEvent.setup();
    renderWithProviders(<PersonalDataExportSection />);
    await user.click(getDownloadButton());
    await screen.findByRole('alert');

    await user.click(getDownloadButton());

    expect(
      await screen.findByText(t('settings.data_export.success'))
    ).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(getDownloadButton()).not.toHaveAttribute('aria-describedby');
    expect(download.createObjectURL).toHaveBeenCalledExactlyOnceWith(
      PERSONAL_DATA_EXPORT_FILE.blob
    );
  });

  it('does not show the alert on 401', async () => {
    mockedExportPersonalData.mockRejectedValueOnce(
      new ApiError('Unauthorized', 401)
    );
    const user = userEvent.setup();
    renderWithProviders(<PersonalDataExportSection />);

    await user.click(getDownloadButton());

    await waitFor(() =>
      expect(getDownloadButton()).not.toHaveAttribute('aria-busy', 'true')
    );
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(download.createObjectURL).not.toHaveBeenCalled();
  });
});
