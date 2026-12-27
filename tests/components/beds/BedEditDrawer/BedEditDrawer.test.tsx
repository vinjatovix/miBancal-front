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
import { toastStore } from '../../../../src/shared/toast/toastStore';
import { LOCATION_PERMISSIONS } from '../../../../src/types/Location/Location';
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
  toastStore.clearToasts();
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

  it.each([
    ['without location', null, 'Huerto Norte', 'Huerto de Lucía'],
    ['of an own location', 'loc-1', 'Huerto Norte', 'Huerto de Lucía'],
    ['of a shared location', 'loc-2', 'Huerto de Lucía', 'Huerto Norte']
  ])(
    'offers a bed %s only the locations of its owner',
    async (_label, locationId, offered, hidden) => {
      const locations = [
        buildLocation({ id: 'loc-1', name: 'Huerto Norte' }),
        buildLocation({
          id: 'loc-2',
          name: 'Huerto de Lucía',
          permission: LOCATION_PERMISSIONS.editor,
          ownerUsername: 'lucia'
        })
      ];
      mockedGetLocationList.mockResolvedValue({
        data: locations,
        pagination: { page: 1, limit: 100, totalPages: 1, totalItems: 2 }
      });
      mockedGetBedForEdit.mockResolvedValue({
        bed: buildBed({ id: 'bed-1', locationId }),
        etag: '"e1"'
      });
      renderDrawer();

      expect(
        await screen.findByRole('option', { name: offered })
      ).toBeVisible();
      expect(
        screen.queryByRole('option', { name: hidden })
      ).not.toBeInTheDocument();
    }
  );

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
      const name = screen.getByLabelText('Nombre del bancal');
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

describe('BedEditDrawer bed type profile', () => {
  const BED_HELP =
    'Un bancal elevado o en el suelo para cultivar directamente. Las medidas van en centímetros.';
  const CONTAINER_HELP =
    'Una maceta, jardinera o saco con sustrato. Indica la profundidad del sustrato, no la altura de la maceta.';
  const SEEDBED_HELP =
    'Una bandeja de alveolos para germinar antes de trasplantar. Una bandeja estándar mide 40 × 30 × 8 cm.';

  const roundPot = buildBed({
    id: 'bed-1',
    name: 'Albahaca',
    locationId: 'loc-1',
    bedType: 'container',
    shape: { kind: 'circle' },
    width: 40,
    height: 40,
    depth: 35
  });

  async function renderWith(bed: ReturnType<typeof buildBed>) {
    mockedGetBedForEdit.mockResolvedValue({ bed, etag: '"e1"' });
    const rendered = renderDrawer();
    await screen.findByRole('option', { name: 'Huerto Norte' });
    return rendered;
  }

  it('shows the container labels, shapes and help for a round pot', async () => {
    await renderWith(roundPot);

    expect(screen.getByLabelText('Diámetro (cm)')).toHaveValue(40);
    expect(screen.getByLabelText('Profundidad de sustrato (cm)')).toHaveValue(
      35
    );
    const name = screen.getByLabelText('Nombre de la maceta o contenedor');
    expect(name).toHaveValue('Albahaca');
    expect(name).toHaveAttribute('placeholder', 'Maceta de albahaca');
    expect(
      screen.getByRole('option', { name: 'Rectangular (jardinera)' })
    ).toBeInTheDocument();
    expect(screen.getByText(CONTAINER_HELP)).toBeInTheDocument();
    expect(screen.getByLabelText('Tipo de bancal')).toHaveDisplayValue(
      'Maceta o contenedor'
    );
  });

  it('switches to the seedbed labels, shapes and help and keeps the measures when the type changes', async () => {
    const { user } = await renderWith(roundPot);

    await user.selectOptions(
      screen.getByLabelText('Tipo de bancal'),
      'Semillero'
    );

    expect(screen.getByLabelText('Diámetro (cm)')).toHaveValue(40);
    expect(screen.getByLabelText('Profundidad (cm)')).toHaveValue(35);
    expect(screen.queryByLabelText('Profundidad de sustrato (cm)')).toBeNull();
    const name = screen.getByLabelText('Nombre del semillero');
    expect(name).toHaveValue('Albahaca');
    expect(name).toHaveAttribute('placeholder', 'Bandeja de tomates');
    expect(
      screen.getByRole('option', { name: 'Rectangular' })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('option', { name: 'Rectangular (jardinera)' })
    ).toBeNull();
    expect(screen.getByText(SEEDBED_HELP)).toBeInTheDocument();
    expect(screen.queryByText(CONTAINER_HELP)).toBeNull();
  });

  it('uses the bed labels and help for a bed without type', async () => {
    await renderWith(buildBed({ id: 'bed-1', locationId: 'loc-1' }));

    expect(screen.getByLabelText('Nombre del bancal')).toBeInTheDocument();
    expect(screen.getByLabelText('Ancho (cm)')).toHaveValue(120);
    expect(screen.getByLabelText('Profundidad (cm)')).toHaveValue(30);
    expect(screen.getByText(BED_HELP)).toBeInTheDocument();
    expect(screen.getByLabelText('Tipo de bancal')).toHaveDisplayValue(
      'Sin indicar'
    );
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
      'an overlap without a declared cause',
      new ApiError('Conflict', 409),
      'La nueva forma se solaparía con otro bancal del plano. Ajusta las medidas o mueve el bancal.'
    ],
    [
      'a declared overlap in the current location',
      new ApiError('Conflict', 409, { conflictType: 'bedOverlap' }),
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

describe('BedEditDrawer relocation conflicts', () => {
  it.each([
    [
      'immovableBedType',
      'Solo las macetas y los semilleros pueden cambiar de ubicación.'
    ],
    [
      'bedOverlap',
      'En la nueva ubicación se solaparía con otro bancal. Deja libre su sitio en ese plano o elige otra ubicación.'
    ],
    [
      'structureBoundary',
      'En la nueva ubicación cruzaría la pared de un invernadero. Deja libre su sitio en ese plano o elige otra ubicación.'
    ]
  ])(
    'explains a %s on the location and keeps the chosen one',
    async (conflictType, message) => {
      mockedGetBedForEdit.mockResolvedValue({
        bed: buildBed({ id: 'bed-1', locationId: 'loc-1' }),
        etag: '"e1"'
      });
      mockedGetLocationList.mockResolvedValue({
        data: [
          buildLocation({ id: 'loc-1', name: 'Huerto Norte' }),
          buildLocation({ id: 'loc-2', name: 'Huerto Sur' })
        ],
        pagination: { page: 1, limit: 100, totalPages: 1, totalItems: 2 }
      });
      mockedUpdateBed.mockRejectedValue(
        new ApiError('Server text', 409, { conflictType })
      );
      const { user, onClose } = renderDrawer();
      await screen.findByRole('option', { name: 'Huerto Sur' });
      const location = screen.getByLabelText(t('bed.form.location_label'));

      await user.selectOptions(location, 'loc-2');
      await user.click(
        screen.getByRole('button', { name: t('bed.edit.submit') })
      );

      expect(await screen.findByRole('alert')).toHaveTextContent(message);
      expect(location).toBeInvalid();
      expect(location).toHaveAccessibleDescription(message);
      expect(location).toHaveValue('loc-2');
      expect(screen.queryByText('Server text')).not.toBeInTheDocument();
      expect(onClose).not.toHaveBeenCalled();
    }
  );
});
