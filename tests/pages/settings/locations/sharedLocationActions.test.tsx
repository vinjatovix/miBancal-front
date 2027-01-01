import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import LocationsPage from '../../../../src/pages/settings/locations/LocationsPage';
import {
  deleteLocation,
  getLocationForEdit,
  getLocationList,
  updateLocation
} from '../../../../src/services/locations.service';
import { leaveSharedLocation } from '../../../../src/services/locationSharing.service';
import { ApiError } from '../../../../src/shared/errors/ApiError';
import { LOCATION_SHARING_FAILURES } from '../../../../src/shared/errors/locationSharingFailure';
import { cultivationLogKeys } from '../../../../src/shared/reactQuery/cultivationLogKeys';
import { locationKeys } from '../../../../src/shared/reactQuery/locationKeys';
import { reminderKeys } from '../../../../src/shared/reactQuery/reminderKeys';
import {
  LOCATION_PERMISSIONS,
  type Location
} from '../../../../src/types/Location/Location';
import { VALID_TEST_TOKEN } from '../../../fixtures/auth/authFixtures';
import { buildLocation } from '../../../fixtures/locations/buildLocation';
import { buildPage } from '../../../fixtures/locationSharing/buildLocationSharing';
import { createTestQueryClient } from '../../../test-utils/createTestQueryClient';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';

vi.mock('../../../../src/services/locations.service', () => ({
  createLocation: vi.fn(),
  deleteLocation: vi.fn(),
  getLocationForEdit: vi.fn(),
  getLocationList: vi.fn(),
  updateLocation: vi.fn()
}));

vi.mock('../../../../src/services/locationSharing.service', () => ({
  leaveSharedLocation: vi.fn()
}));

const OWN = buildLocation({ id: 'loc-own', name: 'Mi huerto' });
const SHARED = buildLocation({
  id: 'loc-shared',
  name: 'Huerto de Lucía',
  permission: LOCATION_PERMISSIONS.editor,
  ownerUsername: 'lucia'
});

function renderPage(locations: readonly Location[]) {
  vi.mocked(getLocationList).mockResolvedValue({
    ...buildPage(locations),
    data: [...locations]
  });
  const queryClient = createTestQueryClient();
  renderWithProviders(<LocationsPage />, {
    route: '/locations',
    initialToken: VALID_TEST_TOKEN,
    queryClient
  });
  return { user: userEvent.setup(), queryClient };
}

beforeEach(() => {
  vi.resetAllMocks();
});

describe('locations that are shared', () => {
  it('lets the owner share and delete, but not leave', async () => {
    renderPage([OWN]);

    expect(
      await screen.findByRole('link', { name: 'Invitar a Mi huerto' })
    ).toHaveAttribute('href', '/locations/loc-own/sharing');
    expect(
      screen.getByRole('button', { name: 'Eliminar Mi huerto' })
    ).toBeVisible();
    expect(
      screen.queryByRole('button', { name: 'Salir de Mi huerto' })
    ).not.toBeInTheDocument();
  });

  it('shows the owner to an editor, who can leave but not share nor delete', async () => {
    renderPage([SHARED]);

    expect(await screen.findByText('Compartida por lucia')).toBeVisible();
    expect(
      screen.getByRole('button', { name: 'Salir de Huerto de Lucía' })
    ).toBeVisible();
    expect(
      screen.queryByRole('link', { name: /^Invitar/ })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /^Eliminar/ })
    ).not.toBeInTheDocument();
  });

  it('leaves after confirming and forgets the plan of that location', async () => {
    vi.mocked(leaveSharedLocation).mockResolvedValue();
    const { user, queryClient } = renderPage([SHARED]);
    const userId = '00000000-0000-4000-8000-000000000001';
    const logListKey = cultivationLogKeys.lists(userId);
    const reminderListKey = reminderKeys.lists(userId);
    queryClient.setQueryData(locationKeys.layout(SHARED.id), {});
    queryClient.setQueryData(logListKey, []);
    queryClient.setQueryData(reminderListKey, []);

    await user.click(
      await screen.findByRole('button', { name: 'Salir de Huerto de Lucía' })
    );
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Salir' }));

    expect(
      await screen.findByText('Has salido de «Huerto de Lucía».')
    ).toBeVisible();
    expect(leaveSharedLocation).toHaveBeenCalledWith(SHARED.id);
    expect(
      queryClient.getQueryData(locationKeys.layout(SHARED.id))
    ).toBeUndefined();
    expect(queryClient.getQueryState(logListKey)?.isInvalidated).toBe(true);
    expect(queryClient.getQueryState(reminderListKey)?.isInvalidated).toBe(
      true
    );
    await waitFor(() => expect(getLocationList).toHaveBeenCalledTimes(2));
  });

  it('explains a withdrawn access when opening the form', async () => {
    vi.mocked(getLocationForEdit).mockRejectedValue(new ApiError('', 404));
    const { user } = renderPage([SHARED]);

    await user.click(
      await screen.findByRole('button', { name: 'Editar Huerto de Lucía' })
    );

    expect(await screen.findByText(/hayas perdido el acceso/)).toBeVisible();
    await waitFor(() => expect(getLocationList).toHaveBeenCalledTimes(2));
  });

  it('explains a withdrawn access when saving the form', async () => {
    vi.mocked(getLocationForEdit).mockResolvedValue({
      location: SHARED,
      etag: '"1"'
    });
    vi.mocked(updateLocation).mockRejectedValue(new ApiError('', 404));
    const { user } = renderPage([SHARED]);

    await user.click(
      await screen.findByRole('button', { name: 'Editar Huerto de Lucía' })
    );
    await user.type(
      await screen.findByDisplayValue('Huerto de Lucía'),
      ' nuevo'
    );
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    expect(await screen.findByText(/hayas perdido el acceso/)).toBeVisible();
    await waitFor(() => expect(getLocationList).toHaveBeenCalledTimes(2));
  });

  it.each([
    [new ApiError('', 403), 'Solo puede eliminarla la persona que la creó.'],
    [
      new ApiError('', 409, {
        conflictType: LOCATION_SHARING_FAILURES.concurrentModification
      }),
      'Alguien estaba cambiando quién puede entrar. Vuelve a intentarlo.'
    ]
  ])('explains why it cannot delete', async (error, text) => {
    vi.mocked(getLocationForEdit).mockResolvedValue({
      location: OWN,
      etag: '"1"'
    });
    vi.mocked(deleteLocation).mockRejectedValue(error);
    const { user } = renderPage([OWN]);

    await user.click(
      await screen.findByRole('button', { name: 'Eliminar Mi huerto' })
    );
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: /Eliminar/ }));

    expect(await screen.findByText(text)).toBeVisible();
  });
});
