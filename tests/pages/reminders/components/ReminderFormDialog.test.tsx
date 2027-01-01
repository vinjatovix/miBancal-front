import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import '../../../../src/i18n/messages/reminders';
import ReminderFormDialog from '../../../../src/pages/reminders/components/ReminderFormDialog/ReminderFormDialog';
import type { ReminderFormLookup } from '../../../../src/pages/reminders/components/ReminderFormDialog/ReminderDialogTarget';
import type { ReminderDialogState } from '../../../../src/pages/reminders/hooks/useReminderDialog';
import { groupCropsByPlant } from '../../../../src/shared/utils/gardenLookup';
import { toReminderView } from '../../../../src/pages/reminders/utils/reminderView';
import {
  createReminder,
  updateReminder
} from '../../../../src/services/reminders.service';
import { AuthProvider } from '../../../../src/shared/auth/AuthContext';
import { setStoredToken } from '../../../../src/shared/auth/session';
import { ApiError } from '../../../../src/shared/errors/ApiError';
import { PreconditionFailedError } from '../../../../src/shared/errors/PreconditionFailedError';
import { ToastProvider } from '../../../../src/shared/toast/ToastContext';
import { createTestJwt } from '../../../fixtures/auth/authFixtures';
import {
  buildCropReminder,
  buildReminder,
  REMINDER_BED_ID
} from '../../../fixtures/reminders/buildReminder';
import { buildSystemReminder } from '../../../fixtures/reminders/buildSystemReminder';
import { buildCropOption } from '../../../fixtures/reminders/buildCropOption';
import { SECOND_TOMATO_CROP_ID } from '../../../fixtures/reminders/buildGardenBed';
import { createTestQueryClient } from '../../../test-utils/createTestQueryClient';

vi.mock('../../../../src/services/reminders.service', () => ({
  createReminder: vi.fn(),
  updateReminder: vi.fn()
}));

const mockedCreateReminder = vi.mocked(createReminder);
const mockedUpdateReminder = vi.mocked(updateReminder);

const TODAY = '2026-12-09';

const BED_1 = {
  id: REMINDER_BED_ID,
  name: 'Bancal Sur',
  locationName: 'Huerto Norte'
};

const BED_WITHOUT_CROPS = {
  id: '7b1c2d3e-4b5a-4968-8776-5a4b3c2d1e00',
  name: 'Bancal Vacío',
  locationName: 'Huerto Norte'
};

const CROP_1 = buildCropOption({ plantName: 'Tomate' });

const CROP_2 = buildCropOption({
  id: SECOND_TOMATO_CROP_ID,
  plantName: 'Tomate',
  variety: 'Cherry',
  sownAt: '2026-10-15'
});

const THIRD_TOMATO_CROP_ID = '4a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c60';

const CROP_3 = buildCropOption({
  id: THIRD_TOMATO_CROP_ID,
  plantName: 'Tomate',
  sownAt: '2026-10-01',
  position: { x: 20, y: 60 }
});

const BED_1_GROUPS = groupCropsByPlant([CROP_3, CROP_2, CROP_1]);
const [CHERRY_GROUP, SAN_MARZANO_GROUP] = BED_1_GROUPS;

const TEST_LOOKUP: ReminderFormLookup = {
  beds: [BED_1, BED_WITHOUT_CROPS],
  bedsById: new Map([
    [BED_1.id, BED_1],
    [BED_WITHOUT_CROPS.id, BED_WITHOUT_CROPS]
  ]),
  cropsById: new Map([
    [CROP_1.id, CROP_1],
    [CROP_2.id, CROP_2],
    [CROP_3.id, CROP_3]
  ]),
  livingCropGroupsByBed: new Map([[BED_1.id, BED_1_GROUPS]])
};

function renderDialog(
  dialog: ReminderDialogState,
  options: {
    lookup?: ReminderFormLookup | null;
    onClose?: () => void;
    onSaved?: () => void;
  } = {}
) {
  const queryClient = createTestQueryClient();
  const onClose = options.onClose ?? vi.fn();
  const onSaved = options.onSaved ?? vi.fn();
  const onGardenChanged = vi.fn();
  const lookup =
    options.lookup === null ? undefined : (options.lookup ?? TEST_LOOKUP);

  render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <ToastProvider>
          <ReminderFormDialog
            dialog={dialog}
            lookup={lookup}
            today={TODAY}
            onClose={onClose}
            onSaved={onSaved}
            onGardenChanged={onGardenChanged}
          />
        </ToastProvider>
      </AuthProvider>
    </QueryClientProvider>
  );

  return { onClose, onSaved, onGardenChanged };
}

async function chooseCrop(
  user: ReturnType<typeof userEvent.setup>,
  target: 'Un cultivo' | 'Una planta',
  cropKey: string
) {
  await user.click(screen.getByRole('radio', { name: target }));
  await user.selectOptions(
    screen.getByRole('combobox', { name: 'Bancal' }),
    BED_1.id
  );
  await user.selectOptions(
    screen.getByRole('combobox', { name: 'Cultivo' }),
    cropKey
  );
}

async function chooseTypeAndSave(user: ReturnType<typeof userEvent.setup>) {
  await user.selectOptions(
    screen.getByRole('combobox', { name: 'Tipo de tarea' }),
    'watering'
  );
  await user.click(screen.getByRole('button', { name: 'Guardar' }));
}

function typeOptions(): (string | null)[] {
  return within(screen.getByRole('combobox', { name: 'Tipo de tarea' }))
    .getAllByRole('option')
    .map((option) => option.textContent);
}

beforeEach(() => {
  vi.clearAllMocks();
  setStoredToken(createTestJwt());
});

describe('ReminderFormDialog', () => {
  it('creates a bed reminder and triggers onSaved with the created response', async () => {
    const user = userEvent.setup();
    const createdReminder = buildReminder({
      id: 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
      scope: 'bed',
      bedId: BED_1.id,
      type: 'watering',
      scheduledDate: '2026-12-15',
      notes: 'Regar al amanecer'
    });
    mockedCreateReminder.mockResolvedValue(createdReminder);
    const { onSaved } = renderDialog({ kind: 'create' });

    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Bancal' }),
      BED_1.id
    );
    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Tipo de tarea' }),
      'watering'
    );
    await user.clear(screen.getByLabelText('Día'));
    await user.type(screen.getByLabelText('Día'), '2026-12-15');
    await user.type(
      screen.getByRole('textbox', { name: 'Notas (opcional)' }),
      'Regar al amanecer'
    );
    await user.click(screen.getByRole('button', { name: 'Guardar' }));

    await waitFor(() => {
      expect(mockedCreateReminder).toHaveBeenCalledWith({
        id: expect.any(String),
        scope: 'bed',
        bedId: BED_1.id,
        type: 'watering',
        scheduledDate: '2026-12-15',
        notes: 'Regar al amanecer'
      });
      expect(onSaved).toHaveBeenCalledWith(createdReminder, 'create');
    });
  });

  it('offers the new kinds of work for a whole bed', () => {
    renderDialog({ kind: 'create' });

    expect(typeOptions()).toEqual(
      expect.arrayContaining([
        'Deshierbe',
        'Acolchado',
        'Entutorado',
        'Preparar la tierra',
        'Siembra',
        'Aclareo',
        'Repicado'
      ])
    );
  });

  it('empties a chosen sowing and stops offering it for one crop', async () => {
    const user = userEvent.setup();
    renderDialog({ kind: 'create' });
    const typeSelect = screen.getByRole('combobox', { name: 'Tipo de tarea' });
    await user.selectOptions(typeSelect, 'Siembra');

    await user.click(screen.getByRole('radio', { name: 'Un cultivo' }));

    expect(typeSelect).toHaveValue('');
    expect(typeOptions()).toContain('Deshierbe');
    expect(typeOptions()).not.toContain('Siembra');
  });

  it('plans the weeding of a whole bed', async () => {
    const user = userEvent.setup();
    mockedCreateReminder.mockResolvedValue(buildReminder({ type: 'weeding' }));
    renderDialog({ kind: 'create' });

    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Bancal' }),
      BED_1.id
    );
    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Tipo de tarea' }),
      'Deshierbe'
    );
    await user.click(screen.getByRole('button', { name: 'Guardar' }));

    await waitFor(() => {
      expect(mockedCreateReminder).toHaveBeenCalledWith(
        expect.objectContaining({ type: 'weeding', scope: 'bed' })
      );
    });
  });

  it('offers each crop of the bed once and clears it when the bed changes', async () => {
    const user = userEvent.setup();
    renderDialog({ kind: 'create' });

    await user.click(screen.getByRole('radio', { name: 'Un cultivo' }));
    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Bancal' }),
      BED_1.id
    );

    const cropSelect = screen.getByRole('combobox', { name: 'Cultivo' });
    expect(
      screen.getByRole('option', { name: 'Tomate · Cherry · 1 planta' })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('option', { name: 'Tomate · San Marzano · 2 plantas' })
    ).toBeInTheDocument();

    await user.selectOptions(cropSelect, SAN_MARZANO_GROUP.key);
    expect(cropSelect).toHaveValue(SAN_MARZANO_GROUP.key);

    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Bancal' }),
      BED_WITHOUT_CROPS.id
    );
    expect(
      screen.queryByRole('combobox', { name: 'Cultivo' })
    ).not.toBeInTheDocument();
  });

  it('plans one crop for every living plant of it', async () => {
    const user = userEvent.setup();
    mockedCreateReminder.mockResolvedValue(buildCropReminder());
    renderDialog({ kind: 'create' });

    await chooseCrop(user, 'Un cultivo', SAN_MARZANO_GROUP.key);
    expect(
      screen.queryByRole('combobox', { name: 'Planta' })
    ).not.toBeInTheDocument();
    await chooseTypeAndSave(user);

    await waitFor(() => {
      expect(mockedCreateReminder).toHaveBeenCalledWith(
        expect.objectContaining({
          scope: 'crops',
          bedId: BED_1.id,
          plantInstanceIds: [CROP_1.id, CROP_3.id]
        })
      );
    });
  });

  it('plans one plant of the chosen crop', async () => {
    const user = userEvent.setup();
    mockedCreateReminder.mockResolvedValue(buildCropReminder());
    renderDialog({ kind: 'create' });

    await chooseCrop(user, 'Una planta', SAN_MARZANO_GROUP.key);
    const plantSelect = screen.getByRole('combobox', { name: 'Planta' });
    expect(
      screen
        .getAllByRole('option', { name: /^Planta \d/ })
        .map((o) => o.textContent)
    ).toEqual([
      'Planta 1 · sembrada el 1 de octubre',
      'Planta 2 · sembrada el 1 de octubre'
    ]);
    await user.selectOptions(plantSelect, CROP_3.id);
    await chooseTypeAndSave(user);

    await waitFor(() => {
      expect(mockedCreateReminder).toHaveBeenCalledWith(
        expect.objectContaining({
          scope: 'crops',
          plantInstanceIds: [CROP_3.id]
        })
      );
    });
  });

  it('asks for the plant when one plant has no plant chosen', async () => {
    const user = userEvent.setup();
    renderDialog({ kind: 'create' });

    await chooseCrop(user, 'Una planta', CHERRY_GROUP.key);
    await chooseTypeAndSave(user);

    expect(await screen.findByText('Elige una planta.')).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Planta' })).toHaveFocus();
    expect(mockedCreateReminder).not.toHaveBeenCalled();
  });

  it('shows no living crops message and allows switching to bed scope', async () => {
    const user = userEvent.setup();
    renderDialog({ kind: 'create' });

    await user.click(screen.getByRole('radio', { name: 'Un cultivo' }));
    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Bancal' }),
      BED_WITHOUT_CROPS.id
    );

    expect(
      screen.getByText('Este bancal no tiene cultivos vivos.')
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: 'Planificar para todo el bancal' })
    );

    expect(screen.getByRole('radio', { name: 'Todo el bancal' })).toBeChecked();
    expect(
      screen.queryByText('Este bancal no tiene cultivos vivos.')
    ).not.toBeInTheDocument();
  });

  it('blocks submit with notes over 1000 characters without calling the service', async () => {
    const user = userEvent.setup();
    renderDialog({ kind: 'create' });

    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Bancal' }),
      BED_1.id
    );
    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Tipo de tarea' }),
      'watering'
    );
    await user.click(screen.getByRole('textbox', { name: 'Notas (opcional)' }));
    await user.paste('a'.repeat(1001));
    await user.click(screen.getByRole('button', { name: 'Guardar' }));

    expect(
      screen.getByText('Escribe 1000 caracteres como máximo.')
    ).toBeInTheDocument();
    expect(mockedCreateReminder).not.toHaveBeenCalled();
  });

  it('omits notes when input contains only whitespace', async () => {
    const user = userEvent.setup();
    mockedCreateReminder.mockResolvedValue(buildReminder());
    renderDialog({ kind: 'create' });

    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Bancal' }),
      BED_1.id
    );
    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Tipo de tarea' }),
      'watering'
    );
    await user.type(
      screen.getByRole('textbox', { name: 'Notas (opcional)' }),
      '    '
    );
    await user.click(screen.getByRole('button', { name: 'Guardar' }));

    await waitFor(() => {
      expect(mockedCreateReminder).toHaveBeenCalledWith(
        expect.not.objectContaining({ notes: expect.anything() })
      );
    });
  });

  it('sends only changed fields and sends null when notes are cleared', async () => {
    const user = userEvent.setup();
    const existingReminder = buildReminder({
      scheduledDate: '2026-12-10',
      type: 'watering',
      notes: 'Notas iniciales'
    });
    const updatedReminder = { ...existingReminder, notes: undefined };
    mockedUpdateReminder.mockResolvedValue(updatedReminder);
    const { onSaved } = renderDialog({
      kind: 'edit',
      view: toReminderView(existingReminder)
    });

    await user.clear(screen.getByRole('textbox', { name: 'Notas (opcional)' }));
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    await waitFor(() => {
      expect(mockedUpdateReminder).toHaveBeenCalledWith(existingReminder, {
        notes: null
      });
      expect(onSaved).toHaveBeenCalledWith(updatedReminder, 'edit');
    });
  });

  it('closes without service call when editing without changes', async () => {
    const user = userEvent.setup();
    const existingReminder = buildReminder();
    const { onClose } = renderDialog({
      kind: 'edit',
      view: toReminderView(existingReminder)
    });

    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    expect(mockedUpdateReminder).not.toHaveBeenCalled();
    expect(onClose).toHaveBeenCalled();
  });

  it.each([
    [
      'system reminder',
      buildSystemReminder(),
      'La app creó esta tarea, así que su tipo no cambia.'
    ],
    [
      'anomaly reminder',
      buildReminder({ anomalySlug: 'mildiu' }),
      'Está enlazada a una plaga o enfermedad, así que su tipo no cambia.'
    ]
  ])(
    'locks type select with explanatory text for %s while keeping day and notes editable',
    async (_label, reminder, expectedExplanation) => {
      renderDialog({
        kind: 'edit',
        view: toReminderView(reminder)
      });

      const typeSelect = screen.getByRole('combobox', {
        name: 'Tipo de tarea'
      });
      expect(typeSelect).toBeDisabled();
      expect(screen.getByText(expectedExplanation)).toBeInTheDocument();
      expect(screen.getByLabelText('Día')).not.toBeDisabled();
      expect(
        screen.getByRole('textbox', { name: 'Notas (opcional)' })
      ).not.toBeDisabled();
    }
  );

  it('renders a crop reminder as fixed descriptive text in edit mode', () => {
    const cropReminder = buildCropReminder({
      bedId: BED_1.id,
      plantInstanceIds: [CROP_1.id, CROP_3.id]
    });

    renderDialog({
      kind: 'edit',
      view: toReminderView(cropReminder)
    });

    expect(screen.getByText('Un cultivo')).toBeInTheDocument();
    expect(screen.getByText('Plantas')).toBeInTheDocument();
    expect(screen.getByText('Tomate · 2 plantas')).toBeInTheDocument();
  });

  it('renders target, bed and plant as fixed descriptive text in edit mode', () => {
    const cropReminder = buildCropReminder({
      bedId: BED_1.id,
      plantInstanceIds: [CROP_1.id]
    });

    renderDialog({
      kind: 'edit',
      view: toReminderView(cropReminder)
    });

    expect(screen.getByText('Para')).toBeInTheDocument();
    expect(screen.getByText('Una planta')).toBeInTheDocument();
    expect(screen.getByText('Bancal Sur')).toBeInTheDocument();
    expect(
      screen.getByText('Tomate · San Marzano · sembrado el 1 de octubre')
    ).toBeInTheDocument();
    expect(screen.queryByRole('radio')).not.toBeInTheDocument();
    expect(
      screen.queryByRole('combobox', { name: 'Bancal' })
    ).not.toBeInTheDocument();
  });

  it('closes when pressing Escape key', async () => {
    const user = userEvent.setup();
    const { onClose } = renderDialog({ kind: 'create' });

    await user.keyboard('{Escape}');

    expect(onClose).toHaveBeenCalled();
  });

  it('retries create silently with a new id on 409 duplicateId', async () => {
    const user = userEvent.setup();
    const createdReminder = buildReminder({ scope: 'bed', bedId: BED_1.id });
    mockedCreateReminder
      .mockRejectedValueOnce(new ApiError('Conflict', 409))
      .mockResolvedValueOnce(createdReminder);
    const { onSaved } = renderDialog({ kind: 'create' });

    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Bancal' }),
      BED_1.id
    );
    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Tipo de tarea' }),
      'watering'
    );
    await user.click(screen.getByRole('button', { name: 'Guardar' }));

    await waitFor(() => {
      expect(mockedCreateReminder).toHaveBeenCalledTimes(2);
      expect(onSaved).toHaveBeenCalledWith(createdReminder, 'create');
    });
    const firstCallId = mockedCreateReminder.mock.calls[0]?.[0].id;
    const secondCallId = mockedCreateReminder.mock.calls[1]?.[0].id;
    expect(firstCallId).not.toEqual(secondCallId);
  });

  it('highlights the crop and refreshes the garden when plants no longer grow', async () => {
    const user = userEvent.setup();
    mockedCreateReminder.mockRejectedValueOnce(
      new ApiError('Conflict', 409, {
        'plantInstanceIds.1': 'no longer grows: it is harvested or dead'
      })
    );
    const { onGardenChanged } = renderDialog({ kind: 'create' });

    await chooseCrop(user, 'Un cultivo', SAN_MARZANO_GROUP.key);
    await chooseTypeAndSave(user);

    expect(
      await screen.findByText(
        'Alguna de las plantas elegidas ya se cosechó o murió.'
      )
    ).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Cultivo' })).toHaveFocus();
    expect(onGardenChanged).toHaveBeenCalled();
    expect(mockedCreateReminder).toHaveBeenCalledTimes(1);
  });

  it('highlights the plant when the one plant no longer grows', async () => {
    const user = userEvent.setup();
    mockedCreateReminder.mockRejectedValueOnce(
      new ApiError('Conflict', 409, { 'plantInstanceIds.0': 'harvested' })
    );
    renderDialog({ kind: 'create' });

    await chooseCrop(user, 'Una planta', SAN_MARZANO_GROUP.key);
    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Planta' }),
      CROP_1.id
    );
    await chooseTypeAndSave(user);

    expect(
      await screen.findByText('Esta planta ya se cosechó o murió.')
    ).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Planta' })).toHaveFocus();
  });

  it('highlights the crop when create fails with 400 cropInOtherBed', async () => {
    const user = userEvent.setup();
    mockedCreateReminder.mockRejectedValueOnce(
      new ApiError('Bad Request', 400, { 'plantInstanceIds.0': 'other bed' })
    );
    renderDialog({ kind: 'create' });

    await chooseCrop(user, 'Un cultivo', CHERRY_GROUP.key);
    await chooseTypeAndSave(user);

    expect(
      await screen.findByText(
        'Alguna de las plantas elegidas ya no está en este bancal.'
      )
    ).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Cultivo' })).toHaveFocus();
  });

  it('plans the plants selected on the layout without asking for them', async () => {
    const user = userEvent.setup();
    const created = buildCropReminder();
    mockedCreateReminder.mockResolvedValue(created);
    const { onSaved } = renderDialog(
      {
        kind: 'selection',
        selection: {
          bedId: BED_1.id,
          bedName: 'Bancal Sur',
          plantInstanceIds: [CROP_1.id, CROP_2.id],
          plantNames: ['zanahoria', 'cebolla'],
          skippedCount: 2
        }
      },
      { lookup: null }
    );

    expect(screen.queryByRole('radio')).not.toBeInTheDocument();
    expect(screen.getByText('Bancal Sur')).toBeInTheDocument();
    expect(
      screen.getByText('zanahoria, cebolla · 2 plantas')
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        'No incluye 2 plantas seleccionadas: están sin guardar o ya no están vivas.'
      )
    ).toBeInTheDocument();

    await chooseTypeAndSave(user);

    await waitFor(() => {
      expect(mockedCreateReminder).toHaveBeenCalledWith(
        expect.objectContaining({
          scope: 'crops',
          bedId: BED_1.id,
          plantInstanceIds: [CROP_1.id, CROP_2.id]
        })
      );
      expect(onSaved).toHaveBeenCalledWith(created, 'create');
    });
  });

  it('explains a refused selection next to the plants', async () => {
    const user = userEvent.setup();
    mockedCreateReminder.mockRejectedValueOnce(
      new ApiError('Conflict', 409, { 'plantInstanceIds.0': 'harvested' })
    );
    const { onGardenChanged } = renderDialog(
      {
        kind: 'selection',
        selection: {
          bedId: BED_1.id,
          bedName: 'Bancal Sur',
          plantInstanceIds: [CROP_1.id],
          plantNames: ['tomate'],
          skippedCount: 0
        }
      },
      { lookup: null }
    );

    await chooseTypeAndSave(user);

    expect(
      await screen.findByText(
        'Alguna de las plantas elegidas ya se cosechó o murió.'
      )
    ).toBeInTheDocument();
    expect(onGardenChanged).toHaveBeenCalled();
  });

  it('shows error toast when create fails with 404 gardenMissing', async () => {
    const user = userEvent.setup();
    mockedCreateReminder.mockRejectedValueOnce(new ApiError('Not Found', 404));
    renderDialog({ kind: 'create' });

    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Bancal' }),
      BED_1.id
    );
    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Tipo de tarea' }),
      'watering'
    );
    await user.click(screen.getByRole('button', { name: 'Guardar' }));

    expect(
      await screen.findByText(
        'El bancal o alguna de las plantas elegidas ya no están disponibles. Hemos actualizado la lista.'
      )
    ).toBeInTheDocument();
  });

  it('closes and shows error toast when edit fails with 404 notFound', async () => {
    const user = userEvent.setup();
    const reminder = buildReminder({ notes: 'Inicial' });
    mockedUpdateReminder.mockRejectedValueOnce(new ApiError('Not Found', 404));
    const { onClose } = renderDialog({
      kind: 'edit',
      view: toReminderView(reminder)
    });

    await user.clear(screen.getByRole('textbox', { name: 'Notas (opcional)' }));
    await user.type(
      screen.getByRole('textbox', { name: 'Notas (opcional)' }),
      'Modificado'
    );
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    expect(
      await screen.findByText('Este recordatorio ya no existe.')
    ).toBeInTheDocument();
    expect(onClose).toHaveBeenCalled();
  });

  it('explains the refusal and closes when edit fails with 403', async () => {
    const user = userEvent.setup();
    mockedUpdateReminder.mockRejectedValueOnce(new ApiError('Forbidden', 403));
    const { onClose, onSaved } = renderDialog({
      kind: 'edit',
      view: toReminderView(buildReminder({ notes: 'Inicial' }))
    });

    await user.type(
      screen.getByRole('textbox', { name: 'Notas (opcional)' }),
      ' y modificado'
    );
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    expect(
      await screen.findByText(
        'No puedes cambiar este recordatorio: alguna de sus plantas está en un huerto que no se comparte contigo.'
      )
    ).toBeInTheDocument();
    expect(onClose).toHaveBeenCalledOnce();
    expect(onSaved).not.toHaveBeenCalled();
  });

  it('closes without retry and shows warning toast when edit fails with 412', async () => {
    const user = userEvent.setup();
    const reminder = buildReminder({ notes: 'Inicial' });
    mockedUpdateReminder.mockRejectedValueOnce(new PreconditionFailedError());
    const { onClose } = renderDialog({
      kind: 'edit',
      view: toReminderView(reminder)
    });

    await user.clear(screen.getByRole('textbox', { name: 'Notas (opcional)' }));
    await user.type(
      screen.getByRole('textbox', { name: 'Notas (opcional)' }),
      'Modificado'
    );
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    expect(
      await screen.findByText(
        'Este recordatorio cambió mientras tanto. Ya ves la versión actual: revísala y vuelve a intentarlo.'
      )
    ).toBeInTheDocument();
    expect(onClose).toHaveBeenCalled();
    expect(mockedUpdateReminder).toHaveBeenCalledTimes(1);
  });
});
