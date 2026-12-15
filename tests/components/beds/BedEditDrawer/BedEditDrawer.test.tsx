import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import BedEditDrawer from '../../../../src/components/beds/BedEditDrawer/BedEditDrawer';
import { t } from '../../../../src/i18n/core/t';
import '../../../../src/i18n/messages/beds';
import {
  getBedForEdit,
  updateBed
} from '../../../../src/services/beds.service';
import { getLocationList } from '../../../../src/services/locations.service';
import { AuthProvider } from '../../../../src/shared/auth/AuthContext';
import {
  clearStoredToken,
  setStoredToken
} from '../../../../src/shared/auth/session';
import { ApiError } from '../../../../src/shared/errors/ApiError';
import { ToastProvider } from '../../../../src/shared/toast/ToastContext';
import { VALID_TEST_TOKEN } from '../../../fixtures/auth/authFixtures';
import { buildBed } from '../../../fixtures/beds/buildBed';
import { buildUnknownShape } from '../../../fixtures/beds/buildBedShape';
import { buildLocation } from '../../../fixtures/locations/buildLocation';
import { createTestQueryClient } from '../../../test-utils/createTestQueryClient';

vi.mock('../../../../src/services/beds.service', () => ({
  getBedForEdit: vi.fn(),
  updateBed: vi.fn()
}));

vi.mock('../../../../src/services/locations.service', () => ({
  getLocationList: vi.fn()
}));

const mockedGetBedForEdit = vi.mocked(getBedForEdit);
const mockedUpdateBed = vi.mocked(updateBed);
const mockedGetLocationList = vi.mocked(getLocationList);

const unplacedBed = buildBed({
  id: 'bed-1',
  name: 'Bancal Sur',
  locationId: null,
  location: null
});

function renderDrawer() {
  const onSaved = vi.fn();
  const onClose = vi.fn();
  render(
    <QueryClientProvider client={createTestQueryClient()}>
      <AuthProvider>
        <ToastProvider>
          <BedEditDrawer
            isOpen
            bedId="bed-1"
            onClose={onClose}
            onSaved={onSaved}
          />
        </ToastProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
  return { user: userEvent.setup(), onSaved, onClose };
}

beforeEach(() => {
  vi.clearAllMocks();
  setStoredToken(VALID_TEST_TOKEN);
  mockedGetBedForEdit.mockResolvedValue({ bed: unplacedBed, etag: '"e1"' });
  mockedGetLocationList.mockResolvedValue({
    data: [buildLocation({ id: 'loc-1', name: 'Huerto Norte' })],
    pagination: { page: 1, limit: 100, totalPages: 1, totalItems: 1 }
  });
});

afterEach(() => {
  clearStoredToken();
});

describe('BedEditDrawer location', () => {
  it('assigns a location to a bed that has none', async () => {
    mockedUpdateBed.mockResolvedValue({
      bed: { ...unplacedBed, locationId: 'loc-1' },
      etag: '"e2"'
    });
    const { user, onSaved } = renderDrawer();

    await screen.findByRole('option', { name: 'Huerto Norte' });
    await user.selectOptions(
      screen.getByLabelText(t('bed.form.location_label')),
      'loc-1'
    );
    await user.click(
      screen.getByRole('button', { name: t('bed.edit.submit') })
    );

    await waitFor(() => {
      expect(mockedUpdateBed).toHaveBeenCalledWith(
        'bed-1',
        { locationId: 'loc-1' },
        '"e1"'
      );
    });
    expect(onSaved).toHaveBeenCalled();
  });

  it('requires a location before saving', async () => {
    const { user } = renderDrawer();

    await screen.findByRole('option', { name: 'Huerto Norte' });
    await user.click(
      screen.getByRole('button', { name: t('bed.edit.submit') })
    );

    expect(
      await screen.findByText(t('bed.form.errors.location_required'))
    ).toBeInTheDocument();
    expect(mockedUpdateBed).not.toHaveBeenCalled();
  });

  it('preselects the current location of a placed bed', async () => {
    mockedGetBedForEdit.mockResolvedValue({
      bed: buildBed({ id: 'bed-1', locationId: 'loc-1' }),
      etag: '"e1"'
    });
    renderDrawer();

    await screen.findByRole('option', { name: 'Huerto Norte' });

    expect(screen.getByLabelText(t('bed.form.location_label'))).toHaveValue(
      'loc-1'
    );
  });
});

describe('BedEditDrawer classification and shape', () => {
  async function saveWith(
    bed: ReturnType<typeof buildBed>,
    edit: (user: ReturnType<typeof userEvent.setup>) => Promise<void>
  ) {
    mockedGetBedForEdit.mockResolvedValue({ bed, etag: '"e1"' });
    mockedUpdateBed.mockResolvedValue({ bed, etag: '"e2"' });
    const { user } = renderDrawer();
    await screen.findByRole('option', { name: 'Huerto Norte' });
    await edit(user);
    await user.click(
      screen.getByRole('button', { name: t('bed.edit.submit') })
    );
    await waitFor(() => expect(mockedUpdateBed).toHaveBeenCalled());
    return mockedUpdateBed.mock.calls[0]?.[1];
  }

  it('sends a null environment when it is cleared', async () => {
    const outdoor = buildBed({
      id: 'bed-1',
      locationId: 'loc-1',
      environment: 'outdoor'
    });

    const patch = await saveWith(outdoor, async (user) => {
      expect(screen.getByLabelText('Entorno')).toHaveDisplayValue('Exterior');
      await user.selectOptions(screen.getByLabelText('Entorno'), 'Sin indicar');
    });

    expect(patch).toEqual({ environment: null });
  });

  it('sends only the bed type when a bed without type gets one', async () => {
    const untyped = buildBed({ id: 'bed-1', locationId: 'loc-1' });

    const patch = await saveWith(untyped, (user) =>
      user.selectOptions(screen.getByLabelText('Tipo de bancal'), 'Elevado')
    );

    expect(patch).toEqual({ bedType: 'raised_bed' });
  });

  it('does not send an unknown shape when only the name changes', async () => {
    const unknown = buildBed({
      id: 'bed-1',
      locationId: 'loc-1',
      shape: buildUnknownShape()
    });

    const patch = await saveWith(unknown, async (user) => {
      expect(screen.getByLabelText('Forma')).toHaveDisplayValue('Otra forma');
      const name = screen.getByLabelText(t('bed.form.name_label'));
      await user.clear(name);
      await user.type(name, 'Bancal Poligonal');
    });

    expect(patch).toEqual({ name: 'Bancal Poligonal' });
  });

  it('sends a round shape when an unknown shape becomes round', async () => {
    const unknown = buildBed({
      id: 'bed-1',
      locationId: 'loc-1',
      width: 90,
      height: 150,
      shape: buildUnknownShape()
    });

    const patch = await saveWith(unknown, (user) =>
      user.selectOptions(screen.getByLabelText('Forma'), 'Redonda')
    );

    expect(patch).toEqual({ shape: { kind: 'circle' }, height: 90 });
  });
});

describe('BedEditDrawer shape conflicts', () => {
  const placed = buildBed({
    id: 'bed-1',
    locationId: 'loc-1',
    width: 120,
    height: 240,
    position: { x: 100, y: 100 },
    rotation: 0
  });

  it.each([
    [
      'crops outside the new shape',
      new ApiError('Conflict', 409, { conflictType: 'bounds' }),
      'Hay cultivos que quedarían fuera de la nueva forma. Muévelos o retíralos antes de cambiarla.'
    ],
    [
      'an overlap with another bed',
      new ApiError('Conflict', 409),
      'La nueva forma se solaparía con otro bancal del plano. Ajusta las medidas o mueve el bancal.'
    ]
  ])(
    'keeps the dialog and the values when the server reports %s',
    async (_, error, message) => {
      mockedGetBedForEdit.mockResolvedValue({ bed: placed, etag: '"e1"' });
      mockedUpdateBed.mockRejectedValue(error);
      const { user, onClose } = renderDrawer();
      await screen.findByRole('option', { name: 'Huerto Norte' });

      await user.selectOptions(screen.getByLabelText('Forma'), 'Redonda');
      await user.click(
        screen.getByRole('button', { name: t('bed.edit.submit') })
      );

      expect(await screen.findByRole('alert')).toHaveTextContent(message);
      expect(screen.getByRole('dialog')).toBeInTheDocument();
      expect(screen.getByLabelText('Forma')).toHaveDisplayValue('Redonda');
      expect(screen.getByLabelText('Diámetro (cm)')).toHaveValue(120);
      expect(onClose).not.toHaveBeenCalled();
    }
  );
});
