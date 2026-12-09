import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import '../../../../../src/i18n/messages/reminders';
import LayoutSelectionReminderDialog from '../../../../../src/pages/locations/LocationLayoutPage/components/LayoutSelectionReminderDialog';
import type { ReminderSelectionTarget } from '../../../../../src/pages/reminders/utils/reminderForm';
import { createReminder } from '../../../../../src/services/reminders.service';
import { AuthProvider } from '../../../../../src/shared/auth/AuthContext';
import { setStoredToken } from '../../../../../src/shared/auth/session';
import { ApiError } from '../../../../../src/shared/errors/ApiError';
import { locationKeys } from '../../../../../src/shared/reactQuery/locationKeys';
import { ToastProvider } from '../../../../../src/shared/toast/ToastContext';
import { createTestJwt } from '../../../../fixtures/auth/authFixtures';
import { buildCropReminder } from '../../../../fixtures/reminders/buildReminder';
import { createTestQueryClient } from '../../../../test-utils/createTestQueryClient';

vi.mock('../../../../../src/services/reminders.service', () => ({
  createReminder: vi.fn()
}));

const mockedCreateReminder = vi.mocked(createReminder);

const SELECTION: ReminderSelectionTarget = {
  bedId: 'd3b07384-d113-48e0-bb12-f0183f05b0c8',
  bedName: 'B1',
  plantInstanceIds: ['carrot-1', 'carrot-2'],
  plantNames: ['zanahoria', 'zanahoria'],
  skippedCount: 0
};

function renderDialog() {
  const queryClient = createTestQueryClient();
  const invalidate = vi.spyOn(queryClient, 'invalidateQueries');
  const onClose = vi.fn();
  render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <ToastProvider>
          <LayoutSelectionReminderDialog
            selection={SELECTION}
            onClose={onClose}
          />
        </ToastProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
  return { onClose, invalidate };
}

async function saveWatering(user: ReturnType<typeof userEvent.setup>) {
  await user.selectOptions(
    screen.getByRole('combobox', { name: 'Tipo de tarea' }),
    'watering'
  );
  await user.click(screen.getByRole('button', { name: 'Guardar' }));
}

beforeEach(() => {
  vi.clearAllMocks();
  setStoredToken(createTestJwt());
});

describe('LayoutSelectionReminderDialog', () => {
  it('plans the selected plants, confirms and closes', async () => {
    const user = userEvent.setup();
    mockedCreateReminder.mockResolvedValue(buildCropReminder());
    const { onClose } = renderDialog();

    expect(
      screen.getByRole('dialog', { name: 'Nuevo recordatorio' })
    ).toBeInTheDocument();
    expect(screen.getByText('zanahoria · 2 plantas')).toBeInTheDocument();

    await saveWatering(user);

    await waitFor(() => {
      expect(mockedCreateReminder).toHaveBeenCalledWith(
        expect.objectContaining({
          scope: 'crops',
          bedId: SELECTION.bedId,
          plantInstanceIds: SELECTION.plantInstanceIds,
          type: 'watering'
        })
      );
      expect(onClose).toHaveBeenCalled();
    });
    expect(await screen.findByText('Recordatorio creado.')).toBeInTheDocument();
  });

  it('refreshes the layout when the API refuses some plants', async () => {
    const user = userEvent.setup();
    mockedCreateReminder.mockRejectedValueOnce(
      new ApiError('Conflict', 409, { 'plantInstanceIds.1': 'harvested' })
    );
    const { onClose, invalidate } = renderDialog();

    await saveWatering(user);

    expect(
      await screen.findByText(
        'Alguna de las plantas elegidas ya se cosechó o murió.'
      )
    ).toBeInTheDocument();
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: locationKeys.layouts()
    });
    expect(onClose).not.toHaveBeenCalled();
  });
});
