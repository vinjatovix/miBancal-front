import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import LocationSharingPage from '../../../src/pages/locationSharing/LocationSharingPage';
import { getLocationForEdit } from '../../../src/services/locations.service';
import {
  getInvitedEmails,
  getLocationEditors,
  inviteToLocation,
  revokeLocationEditor,
  withdrawInvitedEmail
} from '../../../src/services/locationSharing.service';
import { ApiError } from '../../../src/shared/errors/ApiError';
import { LOCATION_SHARING_FAILURES } from '../../../src/shared/errors/locationSharingFailure';
import {
  LOCATION_PERMISSIONS,
  type Location
} from '../../../src/types/Location/Location';
import { VALID_TEST_TOKEN } from '../../fixtures/auth/authFixtures';
import { buildLocation } from '../../fixtures/locations/buildLocation';
import {
  buildInvitationRequestAccepted,
  buildInvitedEmail,
  buildLocationEditor
} from '../../fixtures/locationSharing/buildLocationSharing';
import { renderWithProviders } from '../../test-utils/renderWithProviders';

vi.mock('../../../src/services/locations.service', () => ({
  getLocationForEdit: vi.fn()
}));

vi.mock('../../../src/services/locationSharing.service', () => ({
  getInvitedEmails: vi.fn(),
  getLocationEditors: vi.fn(),
  inviteToLocation: vi.fn(),
  revokeLocationEditor: vi.fn(),
  withdrawInvitedEmail: vi.fn()
}));

const mockedLocation = vi.mocked(getLocationForEdit);
const mockedEmails = vi.mocked(getInvitedEmails);
const mockedEditors = vi.mocked(getLocationEditors);
const mockedInvite = vi.mocked(inviteToLocation);

function serveLocation(overrides: Partial<Location> = {}) {
  mockedLocation.mockResolvedValue({
    location: buildLocation({ id: 'loc-1', ...overrides }),
    etag: '"1"'
  });
}

function renderPage() {
  renderWithProviders(<LocationSharingPage />, {
    route: '/locations/loc-1/sharing',
    path: '/locations/:id/sharing',
    initialToken: VALID_TEST_TOKEN
  });
  return userEvent.setup();
}

async function invite(
  user: ReturnType<typeof userEvent.setup>,
  email: string
): Promise<void> {
  const field = await screen.findByRole('textbox', {
    name: /Correo de la persona/
  });
  if (email) await user.type(field, email);
  await user.click(screen.getByRole('button', { name: 'Invitar' }));
}

beforeEach(() => {
  vi.resetAllMocks();
  serveLocation();
  mockedEmails.mockResolvedValue([]);
  mockedEditors.mockResolvedValue([]);
});

describe('LocationSharingPage', () => {
  it('shows the empty lists of a location nobody else edits', async () => {
    renderPage();

    expect(
      await screen.findByRole('heading', { name: 'Invitar a Huerto de casa' })
    ).toBeVisible();
    expect(await screen.findByText('No hay correos invitados.')).toBeVisible();
    expect(
      await screen.findByText('Todavía no puede editar nadie más.')
    ).toBeVisible();
  });

  it('invites, reads the list again and never says whether the account exists', async () => {
    mockedInvite.mockResolvedValue(buildInvitationRequestAccepted());
    const user = renderPage();

    await invite(user, '  amiga@example.com ');

    expect(
      await screen.findByText(
        'Hemos guardado la invitación para amiga@example.com. Solo llega si ese correo tiene una cuenta activa. Si aún no la tiene, pídele que la cree y vuelve a invitarle.'
      )
    ).toBeVisible();
    expect(mockedInvite).toHaveBeenCalledWith('loc-1', {
      email: 'amiga@example.com'
    });
    await waitFor(() => expect(mockedEmails).toHaveBeenCalledTimes(2));
  });

  it.each([
    ['', 'Escribe un correo.'],
    ['amiga', 'Escribe un correo válido.']
  ])('does not send the email «%s»', async (email, text) => {
    const user = renderPage();

    await invite(user, email);

    expect(await screen.findByText(text)).toBeVisible();
    expect(mockedInvite).not.toHaveBeenCalled();
  });

  it.each([
    [new ApiError('', 400), /No puedes invitar a este correo/],
    [new ApiError('', 403), /la persona que creó la ubicación/],
    [new ApiError('', 429), /10 invitaciones en 24 horas/],
    [
      new ApiError('', 409, {
        conflictType: LOCATION_SHARING_FAILURES.alreadyEditor
      }),
      /ya puede editar/
    ],
    [
      new ApiError('', 409, {
        conflictType: LOCATION_SHARING_FAILURES.editorLimitReached
      }),
      /Quita a una para invitar a otra/
    ]
  ])('explains why the invitation was refused', async (error, text) => {
    mockedInvite.mockRejectedValue(error);
    const user = renderPage();

    await invite(user, 'amiga@example.com');

    expect(await screen.findByText(text)).toBeVisible();
    expect(
      screen.getByRole('textbox', { name: /Correo de la persona/ })
    ).toHaveValue('amiga@example.com');
  });

  it('withdraws an invited email after confirming', async () => {
    const invited = buildInvitedEmail();
    mockedEmails.mockResolvedValueOnce([invited]);
    vi.mocked(withdrawInvitedEmail).mockResolvedValue();
    const user = renderPage();

    await user.click(
      await screen.findByRole('button', {
        name: 'Retirar la invitación de amiga@example.com'
      })
    );
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Retirar' }));

    expect(await screen.findByText('Invitación retirada.')).toBeVisible();
    expect(withdrawInvitedEmail).toHaveBeenCalledWith('loc-1', invited.id);
    expect(await screen.findByText('No hay correos invitados.')).toBeVisible();
  });

  it('removes the access of an editor after confirming', async () => {
    const editor = buildLocationEditor();
    mockedEditors.mockResolvedValueOnce([editor]);
    vi.mocked(revokeLocationEditor).mockResolvedValue();
    const user = renderPage();

    await user.click(
      await screen.findByRole('button', { name: 'Quitar el acceso a mateo' })
    );
    const dialog = await screen.findByRole('dialog');
    await user.click(
      within(dialog).getByRole('button', { name: 'Quitar acceso' })
    );

    expect(
      await screen.findByText('mateo ya no puede editar esta ubicación.')
    ).toBeVisible();
    expect(revokeLocationEditor).toHaveBeenCalledWith('loc-1', editor.id);
  });

  it('tells an editor that only the owner shares, without reading the people', async () => {
    serveLocation({
      permission: LOCATION_PERMISSIONS.editor,
      ownerUsername: 'lucia'
    });
    renderPage();

    expect(
      await screen.findByRole('heading', { name: /Solo puede invitar/ })
    ).toBeVisible();
    expect(mockedEmails).not.toHaveBeenCalled();
    expect(mockedEditors).not.toHaveBeenCalled();
  });

  it('says that the access may be gone when the location is not found', async () => {
    mockedLocation.mockRejectedValue(new ApiError('', 404));
    renderPage();

    expect(await screen.findByText(/te hayan quitado el acceso/)).toBeVisible();
  });
});
