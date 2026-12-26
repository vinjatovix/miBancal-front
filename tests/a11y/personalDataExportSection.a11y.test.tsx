import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { t } from '../../src/i18n/core/t';
import '../../src/i18n/messages/settings';
import PersonalDataExportSection from '../../src/pages/settings/components/PersonalDataExportSection/PersonalDataExportSection';
import { exportPersonalData } from '../../src/services/users.service';
import { ApiError } from '../../src/shared/errors/ApiError';
import {
  PERSONAL_DATA_EXPORT_FILE,
  holdPersonalDataExport
} from '../fixtures/users/personalDataExport';
import { expectNoAxeViolations } from '../test-utils/axe';
import {
  stubBlobDownload,
  type BlobDownloadStub
} from '../test-utils/stubBlobDownload';
import { renderWithProviders } from '../test-utils/renderWithProviders';
import { silenceConsoleError } from '../test-utils/unexpectedErrorReports';

vi.mock('../../src/services/users.service', () => ({
  exportPersonalData: vi.fn()
}));

const mockedExportPersonalData = vi.mocked(exportPersonalData);

describe('personal data export section a11y', () => {
  let download: BlobDownloadStub;

  beforeEach(() => {
    vi.clearAllMocks();
    download = stubBlobDownload();
  });

  afterEach(() => {
    download.restore();
    vi.restoreAllMocks();
  });

  it.each(['light', 'dark'] as const)(
    'has no axe violations while idle (%s)',
    async (theme) => {
      const { container } = renderWithProviders(<PersonalDataExportSection />);

      expect(
        screen.getByRole('button', { name: t('settings.data_export.action') })
      ).toBeInTheDocument();
      await expectNoAxeViolations(container, { theme });
    }
  );

  it.each(['light', 'dark'] as const)(
    'has no axe violations while preparing the copy (%s)',
    async (theme) => {
      const pending = holdPersonalDataExport(mockedExportPersonalData);
      const user = userEvent.setup();
      const { container } = renderWithProviders(<PersonalDataExportSection />);
      const button = screen.getByRole('button', {
        name: t('settings.data_export.action')
      });

      await user.click(button);

      expect(button).toHaveAttribute('aria-busy', 'true');
      expect(
        screen.getByText(t('settings.data_export.preparing_status'))
      ).toBeInTheDocument();
      await expectNoAxeViolations(container, { theme });
      await act(async () => pending.resolve(PERSONAL_DATA_EXPORT_FILE));
    }
  );

  it.each(['light', 'dark'] as const)(
    'has no axe violations with the error alert shown (%s)',
    async (theme) => {
      silenceConsoleError();
      mockedExportPersonalData.mockRejectedValueOnce(
        new ApiError('Export failed', 500)
      );
      const user = userEvent.setup();
      const { container } = renderWithProviders(<PersonalDataExportSection />);

      await user.click(
        screen.getByRole('button', { name: t('settings.data_export.action') })
      );

      expect(await screen.findByRole('alert')).toHaveAttribute(
        'id',
        'data-export-error'
      );
      expect(
        screen.getByRole('button', { name: t('settings.data_export.action') })
      ).toHaveAttribute('aria-describedby', 'data-export-error');
      await expectNoAxeViolations(container, { theme });
    }
  );
});
