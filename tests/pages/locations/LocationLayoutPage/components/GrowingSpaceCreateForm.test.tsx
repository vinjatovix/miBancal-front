import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import GrowingSpaceCreateForm from '../../../../../src/pages/locations/LocationLayoutPage/components/GrowingSpaceCreateForm';
import type { GrowingSpaceKind } from '../../../../../src/components/beds/BedForm/growingSpaceProfiles';
import { createBed } from '../../../../../src/services/beds.service';
import { ApiError } from '../../../../../src/shared/errors/ApiError';
import { NetworkError } from '../../../../../src/shared/errors/NetworkError';
import { VALID_TEST_TOKEN } from '../../../../fixtures/auth/authFixtures';
import { buildBed } from '../../../../fixtures/beds/buildBed';
import { renderWithProviders } from '../../../../test-utils/renderWithProviders';

vi.mock('../../../../../src/services/beds.service', () => ({
  createBed: vi.fn()
}));

const mockedCreateBed = vi.mocked(createBed);

const BED_HELP =
  'Un bancal elevado o en el suelo para cultivar directamente. Las medidas van en centímetros.';
const CONTAINER_HELP =
  'Una maceta, jardinera o saco con sustrato. Indica la profundidad del sustrato, no la altura de la maceta.';
const SEEDBED_HELP =
  'Una bandeja de alveolos para germinar antes de trasplantar. Una bandeja estándar mide 40 × 30 × 8 cm.';
const GREENHOUSE_RULE_MESSAGE =
  'El bancal está dentro de un invernadero, así que su entorno solo puede ser invernadero. Muévelo fuera para cambiarlo.';

interface CreationCase {
  readonly kind: GrowingSpaceKind;
  readonly nameLabel: string;
  readonly name: string;
  readonly measures: readonly (readonly [string, string])[];
  readonly environment: string;
  readonly request: Readonly<Record<string, unknown>>;
}

const CREATIONS: readonly CreationCase[] = [
  {
    kind: 'container',
    nameLabel: 'Nombre de la maceta o contenedor',
    name: 'Albahaca',
    measures: [
      ['Diámetro (cm)', '40'],
      ['Profundidad de sustrato (cm)', '35']
    ],
    environment: 'Exterior',
    request: {
      name: 'Albahaca',
      bedType: 'container',
      shape: { kind: 'circle' },
      width: 40,
      height: 40,
      depth: 35,
      environment: 'outdoor'
    }
  },
  {
    kind: 'seedbed',
    nameLabel: 'Nombre del semillero',
    name: 'Bandeja de tomates',
    measures: [
      ['Ancho (cm)', '40'],
      ['Largo (cm)', '30'],
      ['Profundidad (cm)', '8']
    ],
    environment: 'Interior',
    request: {
      name: 'Bandeja de tomates',
      bedType: 'seedbed',
      shape: { kind: 'rectangle' },
      width: 40,
      height: 30,
      depth: 8,
      environment: 'indoor'
    }
  }
];

function renderForm(kind: GrowingSpaceKind) {
  const onCreated = vi.fn();
  const onClose = vi.fn();
  renderWithProviders(
    <GrowingSpaceCreateForm
      kind={kind}
      locationId="loc-1"
      onCreated={onCreated}
      onClose={onClose}
    />,
    { initialToken: VALID_TEST_TOKEN }
  );
  return { user: userEvent.setup(), onCreated, onClose };
}

async function fillRoundPot(user: ReturnType<typeof userEvent.setup>) {
  await user.type(
    screen.getByLabelText('Nombre de la maceta o contenedor'),
    'Albahaca'
  );
  await user.type(screen.getByLabelText('Diámetro (cm)'), '40');
  await user.type(screen.getByLabelText('Profundidad de sustrato (cm)'), '35');
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('GrowingSpaceCreateForm', () => {
  it('opens the bed form as raised and rectangular', () => {
    renderForm('bed');

    const dialog = screen.getByRole('dialog', {
      name: 'Nuevo bancal',
      description: BED_HELP
    });

    expect(
      within(dialog).getByRole('radio', { name: 'Elevado' })
    ).toBeChecked();
    expect(within(dialog).getByLabelText('Forma')).toHaveDisplayValue(
      'Rectangular'
    );
  });

  it('opens the container form as a round pot with substrate depth', () => {
    renderForm('container');

    const dialog = screen.getByRole('dialog', {
      name: 'Nueva maceta o contenedor',
      description: CONTAINER_HELP
    });

    expect(within(dialog).getByLabelText('Forma')).toHaveDisplayValue(
      'Redonda'
    );
    expect(within(dialog).getByLabelText('Diámetro (cm)')).toBeInTheDocument();
    expect(
      within(dialog).getByLabelText('Profundidad de sustrato (cm)')
    ).toBeInTheDocument();
  });

  it('switches the container form to planter measures', async () => {
    const { user } = renderForm('container');

    await user.selectOptions(
      screen.getByLabelText('Forma'),
      'Rectangular (jardinera)'
    );

    expect(screen.getByLabelText('Ancho (cm)')).toBeInTheDocument();
    expect(screen.getByLabelText('Largo (cm)')).toBeInTheDocument();
    expect(
      screen.getByLabelText('Profundidad de sustrato (cm)')
    ).toBeInTheDocument();
  });

  it('opens the seedbed form as rectangular', () => {
    renderForm('seedbed');

    const dialog = screen.getByRole('dialog', {
      name: 'Nuevo semillero',
      description: SEEDBED_HELP
    });

    expect(within(dialog).getByLabelText('Forma')).toHaveDisplayValue(
      'Rectangular'
    );
  });

  it.each<[GrowingSpaceKind, number]>([
    ['bed', 3],
    ['container', 2],
    ['seedbed', 3]
  ])(
    'asks for no location in the %s form and starts with %i empty measures and no environment',
    (kind, measureCount) => {
      renderForm(kind);

      expect(screen.getByRole('dialog')).toBeInTheDocument();
      expect(
        screen
          .getAllByRole<HTMLInputElement>('spinbutton')
          .map((input) => input.value)
      ).toEqual(Array.from({ length: measureCount }, () => ''));
      expect(screen.queryByLabelText('Ubicación')).toBeNull();
      expect(
        screen.queryByRole('button', { name: 'Crear nueva ubicación' })
      ).toBeNull();
      expect(screen.getByLabelText('Entorno')).toHaveDisplayValue(
        'Sin indicar'
      );
    }
  );

  it.each<[GrowingSpaceKind, string, readonly (readonly [string, string])[]]>([
    [
      'seedbed',
      SEEDBED_HELP,
      [
        ['Ancho (cm)', '40'],
        ['Largo (cm)', '30'],
        ['Profundidad (cm)', '8']
      ]
    ],
    [
      'container',
      CONTAINER_HELP,
      [
        ['Diámetro (cm)', '40'],
        ['Profundidad de sustrato (cm)', '35']
      ]
    ],
    [
      'bed',
      BED_HELP,
      [
        ['Ancho (cm)', '120'],
        ['Largo (cm)', '300'],
        ['Profundidad (cm)', '30']
      ]
    ]
  ])(
    'shows the %s reference measures as examples of empty fields under its help',
    (kind, help, examples) => {
      renderForm(kind);

      const dialog = screen.getByRole('dialog');
      expect(dialog).toHaveAccessibleDescription(help);
      for (const [label, example] of examples) {
        const field = within(dialog).getByLabelText(label);
        expect(field).toHaveAttribute('placeholder', example);
        expect(field).toHaveValue(null);
      }
    }
  );

  it('marks every empty seedbed measure as required and sends nothing on submit', async () => {
    const { user } = renderForm('seedbed');
    await user.type(
      screen.getByLabelText('Nombre del semillero'),
      'Bandeja de tomates'
    );

    await user.click(screen.getByRole('button', { name: 'Crear' }));

    for (const label of ['Ancho (cm)', 'Largo (cm)', 'Profundidad (cm)']) {
      const field = screen.getByLabelText(label);
      expect(field).toHaveAttribute('aria-invalid', 'true');
      expect(field).toHaveAccessibleDescription(
        'Las medidas son obligatorias.'
      );
    }
    expect(mockedCreateBed).toHaveBeenCalledTimes(0);
  });

  it.each<GrowingSpaceKind>(['container', 'seedbed'])(
    'offers no bed type control in the %s form',
    (kind) => {
      renderForm(kind);

      expect(screen.getByRole('dialog')).toBeInTheDocument();
      expect(
        screen.queryByRole('radiogroup', { name: 'Tipo de bancal' })
      ).toBeNull();
      expect(
        screen.queryByRole('combobox', { name: 'Tipo de bancal' })
      ).toBeNull();
    }
  );

  it.each(CREATIONS)(
    'creates the $kind with its type, measures and environment in the layout location without a position',
    async ({ kind, nameLabel, name, measures, environment, request }) => {
      mockedCreateBed.mockResolvedValue({
        bed: buildBed({ id: 'bed-created', name }),
        etag: '"1"'
      });
      const { user, onCreated } = renderForm(kind);
      await user.type(screen.getByLabelText(nameLabel), name);
      for (const [label, value] of measures) {
        await user.type(screen.getByLabelText(label), value);
      }
      await user.selectOptions(screen.getByLabelText('Entorno'), environment);

      await user.click(screen.getByRole('button', { name: 'Crear' }));

      await waitFor(() =>
        expect(onCreated).toHaveBeenCalledWith('bed-created')
      );
      expect(mockedCreateBed).toHaveBeenCalledTimes(1);
      expect(mockedCreateBed.mock.calls[0]![0]).toEqual({
        ...request,
        id: expect.any(String),
        locationId: 'loc-1'
      });
    }
  );

  it('closes without sending anything when cancelling', async () => {
    const { user, onClose } = renderForm('container');
    await fillRoundPot(user);

    await user.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(mockedCreateBed).not.toHaveBeenCalled();
  });

  it('disables the submit button as «Creando…» while the creation is pending', async () => {
    mockedCreateBed.mockReturnValue(new Promise(() => {}));
    const { user } = renderForm('container');
    await fillRoundPot(user);

    await user.click(screen.getByRole('button', { name: 'Crear' }));

    expect(
      await screen.findByRole('button', { name: 'Creando…' })
    ).toBeDisabled();
  });

  it('sends a single request for two submits in the same tick', async () => {
    mockedCreateBed.mockReturnValue(new Promise(() => {}));
    const { user } = renderForm('container');
    await fillRoundPot(user);
    const submit = screen.getByRole('button', { name: 'Crear' });

    fireEvent.click(submit);
    fireEvent.click(submit);

    await screen.findByRole('button', { name: 'Creando…' });
    expect(mockedCreateBed).toHaveBeenCalledTimes(1);
  });

  it('marks the empty name invalid and sends nothing on submit', async () => {
    const { user } = renderForm('container');

    await user.click(screen.getByRole('button', { name: 'Crear' }));

    expect(
      screen.getByLabelText('Nombre de la maceta o contenedor')
    ).toHaveAttribute('aria-invalid', 'true');
    expect(mockedCreateBed).not.toHaveBeenCalled();
  });

  it.each([
    ['Elevado', 'raised_bed'],
    ['En suelo', 'in_ground']
  ])('sends the bed type chosen as «%s»', async (choice, bedType) => {
    mockedCreateBed.mockResolvedValue({
      bed: buildBed({ id: 'bed-zanahorias' }),
      etag: '"1"'
    });
    const { user, onCreated } = renderForm('bed');
    await user.type(screen.getByLabelText('Nombre del bancal'), 'Zanahorias');
    await user.type(screen.getByLabelText('Ancho (cm)'), '120');
    await user.type(screen.getByLabelText('Largo (cm)'), '300');
    await user.type(screen.getByLabelText('Profundidad (cm)'), '30');
    await user.click(screen.getByRole('radio', { name: choice }));

    await user.click(screen.getByRole('button', { name: 'Crear' }));

    await waitFor(() =>
      expect(onCreated).toHaveBeenCalledWith('bed-zanahorias')
    );
    expect(mockedCreateBed.mock.calls[0]![0]).toMatchObject({ bedType });
  });

  it.each([
    [
      'name',
      'bed.form.errors.name_too_long',
      'Nombre de la maceta o contenedor',
      'El nombre no puede superar los 200 caracteres.'
    ],
    [
      'width',
      'bed.form.errors.dimension_min',
      'Diámetro (cm)',
      'La medida debe ser mayor que 0 cm.'
    ]
  ])(
    'marks the field behind a server %s error on a round pot with its message',
    async (serverField, messageKey, label, message) => {
      mockedCreateBed.mockRejectedValue(
        new ApiError('Bad request', 400, { [serverField]: messageKey })
      );
      const { user, onCreated } = renderForm('container');
      await fillRoundPot(user);

      await user.click(screen.getByRole('button', { name: 'Crear' }));

      await waitFor(() =>
        expect(screen.getByLabelText(label)).toHaveAttribute(
          'aria-invalid',
          'true'
        )
      );
      expect(screen.getByLabelText(label)).toHaveAccessibleDescription(message);
      expect(onCreated).not.toHaveBeenCalled();
    }
  );

  it('keeps the data and flags the environment on a greenhouse rule rejection', async () => {
    mockedCreateBed.mockRejectedValue(
      new ApiError('Conflict', 409, { conflictType: 'greenhouseEnvironment' })
    );
    const { user, onCreated } = renderForm('container');
    await fillRoundPot(user);

    await user.click(screen.getByRole('button', { name: 'Crear' }));

    await waitFor(() =>
      expect(screen.getByLabelText('Entorno')).toHaveAttribute(
        'aria-invalid',
        'true'
      )
    );
    expect(screen.getByRole('alert')).toHaveTextContent(
      GREENHOUSE_RULE_MESSAGE
    );
    expect(
      screen.getByLabelText('Nombre de la maceta o contenedor')
    ).toHaveValue('Albahaca');
    expect(onCreated).not.toHaveBeenCalled();
  });

  it('keeps the data and warns when the network fails', async () => {
    mockedCreateBed.mockRejectedValue(
      new NetworkError(new TypeError('Failed to fetch'))
    );
    const { user, onCreated } = renderForm('container');
    await fillRoundPot(user);

    await user.click(screen.getByRole('button', { name: 'Crear' }));

    expect(
      await screen.findByText('No se ha podido crear. Inténtalo de nuevo.')
    ).toBeInTheDocument();
    expect(
      screen.getByLabelText('Nombre de la maceta o contenedor')
    ).toHaveValue('Albahaca');
    expect(onCreated).not.toHaveBeenCalled();
  });

  it('warns instead of failing silently on a concurrent modification', async () => {
    mockedCreateBed.mockRejectedValue(
      new ApiError('Conflict', 409, { conflictType: 'concurrentModification' })
    );
    const { user, onCreated } = renderForm('container');
    await fillRoundPot(user);

    await user.click(screen.getByRole('button', { name: 'Crear' }));

    expect(
      await screen.findByText('No se ha podido crear. Inténtalo de nuevo.')
    ).toBeInTheDocument();
    expect(onCreated).not.toHaveBeenCalled();
  });
});
