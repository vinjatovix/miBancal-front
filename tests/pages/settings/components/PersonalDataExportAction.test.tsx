import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import '../../../../src/i18n/messages/settings';
import PersonalDataExportAction from '../../../../src/pages/settings/components/PersonalDataExportSection/PersonalDataExportAction';
import { exportPersonalData } from '../../../../src/services/users.service';
import { ApiError } from '../../../../src/shared/errors/ApiError';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { silenceConsoleError } from '../../../test-utils/unexpectedErrorReports';

vi.mock('../../../../src/services/users.service', () => ({
  exportPersonalData: vi.fn()
}));

const mockedExportPersonalData = vi.mocked(exportPersonalData);
const onExportedChange = vi.fn();

function actionButtons() {
  return screen.getAllByRole('button', { name: 'Descargar mis datos' });
}

describe('PersonalDataExportAction', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('ties each error to its own button', async () => {
    silenceConsoleError();
    mockedExportPersonalData.mockRejectedValue(
      new ApiError('Export failed', 500)
    );
    const user = userEvent.setup();
    renderWithProviders(
      <>
        <PersonalDataExportAction onExportedChange={onExportedChange} />
        <PersonalDataExportAction onExportedChange={onExportedChange} />
      </>
    );

    await user.click(actionButtons()[0]);
    await screen.findByRole('alert');
    await user.click(actionButtons()[1]);
    await waitFor(() => expect(screen.getAllByRole('alert')).toHaveLength(2));

    const alertIds = screen.getAllByRole('alert').map(({ id }) => id);
    expect(new Set(alertIds).size).toBe(2);
    expect(
      actionButtons().map((button) => button.getAttribute('aria-describedby'))
    ).toEqual(alertIds);
    expect(onExportedChange).not.toHaveBeenCalledWith(true);
  });
});
