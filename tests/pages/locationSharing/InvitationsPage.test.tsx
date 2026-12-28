import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import InvitationsPage from '../../../src/pages/locationSharing/InvitationsPage';
import {
  acceptLocationInvitation,
  declineLocationInvitation,
  getLocationInvitations
} from '../../../src/services/locationSharing.service';
import { ApiError } from '../../../src/shared/errors/ApiError';
import { LOCATION_SHARING_FAILURES } from '../../../src/shared/errors/locationSharingFailure';
import { cultivationLogKeys } from '../../../src/shared/reactQuery/cultivationLogKeys';
import { locationKeys } from '../../../src/shared/reactQuery/locationKeys';
import { reminderKeys } from '../../../src/shared/reactQuery/reminderKeys';
import { VALID_TEST_TOKEN } from '../../fixtures/auth/authFixtures';
import {
  buildGrantedLocationAccess,
  buildLocationInvitation,
  SHARED_LOCATION_ID
} from '../../fixtures/locationSharing/buildLocationSharing';
import { createTestQueryClient } from '../../test-utils/createTestQueryClient';
import { TEST_USER_ID } from '../../test-utils/providersWrapper';
import { renderWithProviders } from '../../test-utils/renderWithProviders';

vi.mock('../../../src/services/locationSharing.service', () => ({
  acceptLocationInvitation: vi.fn(),
  declineLocationInvitation: vi.fn(),
  getLocationInvitations: vi.fn()
}));

const mockedAccept = vi.mocked(acceptLocationInvitation);
const mockedDecline = vi.mocked(declineLocationInvitation);
const mockedList = vi.mocked(getLocationInvitations);

const ACCEPT = 'Aceptar la invitación a Huerto del río';
const DECLINE = 'Rechazar la invitación a Huerto del río';

function renderPage() {
  const queryClient = createTestQueryClient();
  renderWithProviders(<InvitationsPage />, {
    initialToken: VALID_TEST_TOKEN,
    queryClient
  });
  return { user: userEvent.setup(), queryClient };
}

beforeEach(() => {
  vi.resetAllMocks();
  mockedList.mockResolvedValue([buildLocationInvitation()]);
});

describe('InvitationsPage', () => {
  it('shows who invites, to what and until when', async () => {
    renderPage();

    expect(screen.getByText('Cargando tus invitaciones...')).toBeVisible();
    const card = await screen.findByRole('listitem');
    expect(
      within(card).getByRole('heading', { name: 'Huerto del río' })
    ).toBeVisible();
    expect(within(card).getByText(/lucia te invita/)).toBeVisible();
    expect(within(card).getByText(/27 de diciembre de 2026/)).toBeVisible();
  });

  it('explains an empty list, also for somebody signed in with another account', async () => {
    mockedList.mockResolvedValue([]);
    renderPage();

    expect(
      await screen.findByText('No tienes invitaciones por responder')
    ).toBeVisible();
    expect(screen.getByText(/otra cuenta/)).toBeVisible();
  });

  it('offers a retry when the list cannot be read', async () => {
    mockedList.mockRejectedValueOnce(new ApiError('Failure', 500));
    const { user } = renderPage();

    await user.click(await screen.findByRole('button', { name: 'Reintentar' }));

    expect(
      await screen.findByRole('heading', { name: 'Huerto del río' })
    ).toBeVisible();
  });

  it('accepts, refreshes the locations and links to the new one', async () => {
    mockedAccept.mockResolvedValue(buildGrantedLocationAccess());
    const { user, queryClient } = renderPage();
    const listKey = locationKeys.lists(TEST_USER_ID);
    const logListKey = cultivationLogKeys.lists(TEST_USER_ID);
    const reminderListKey = reminderKeys.lists(TEST_USER_ID);
    queryClient.setQueryData(listKey, []);
    queryClient.setQueryData(logListKey, []);
    queryClient.setQueryData(reminderListKey, []);
    const accept = await screen.findByRole('button', { name: ACCEPT });
    mockedList.mockResolvedValue([]);

    await user.click(accept);

    expect(
      await screen.findByText('Ya puedes editar «Huerto del río».')
    ).toBeVisible();
    expect(
      screen.getByRole('link', { name: 'Ver «Huerto del río»' })
    ).toHaveAttribute('href', `/locations/${SHARED_LOCATION_ID}/layout`);
    expect(queryClient.getQueryState(listKey)?.isInvalidated).toBe(true);
    expect(queryClient.getQueryState(logListKey)?.isInvalidated).toBe(true);
    expect(queryClient.getQueryState(reminderListKey)?.isInvalidated).toBe(
      true
    );
    await waitFor(() =>
      expect(
        screen.queryByRole('button', { name: ACCEPT })
      ).not.toBeInTheDocument()
    );
  });

  it('declines only after confirming', async () => {
    mockedDecline.mockResolvedValue();
    const { user } = renderPage();

    await user.click(await screen.findByRole('button', { name: DECLINE }));
    const dialog = await screen.findByRole('dialog');
    expect(mockedDecline).not.toHaveBeenCalled();
    await user.click(within(dialog).getByRole('button', { name: 'Rechazar' }));

    expect(
      await screen.findByText('Has rechazado la invitación.')
    ).toBeVisible();
    expect(mockedDecline.mock.calls[0]?.[0]).toBe(buildLocationInvitation().id);
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    );
  });

  it.each([
    [new ApiError('', 404), /Esta invitación ya no vale/],
    [
      new ApiError('', 409, {
        conflictType: LOCATION_SHARING_FAILURES.editorLimitReached
      }),
      /Tu invitación sigue aquí/
    ],
    [
      new ApiError('', 409, {
        conflictType: LOCATION_SHARING_FAILURES.concurrentModification
      }),
      /Vuelve a intentarlo/
    ]
  ])(
    'explains why it cannot accept and reads the list again',
    async (error, text) => {
      mockedAccept.mockRejectedValue(error);
      const { user } = renderPage();

      await user.click(await screen.findByRole('button', { name: ACCEPT }));

      expect(await screen.findByText(text)).toBeVisible();
      await waitFor(() => expect(mockedList).toHaveBeenCalledTimes(2));
    }
  );
});
