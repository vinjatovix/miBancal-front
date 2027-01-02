import { screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getCultivationLogEntry } from '../../../../src/services/cultivationLog.service';
import { ApiError } from '../../../../src/shared/errors/ApiError';
import { NetworkError } from '../../../../src/shared/errors/NetworkError';
import { buildWateringEntry } from '../../../fixtures/cultivationLog/buildCultivationLogEntry';
import { formMocks, renderLogForm, setUpLogForm } from './logFormDialogHarness';

vi.mock('../../../../src/services/cultivationLog.service', () => ({
  recordCultivationLogEntry: vi.fn(),
  deleteCultivationLogEntry: vi.fn(),
  getLogDeletionPreview: vi.fn(),
  getCultivationLogEntry: vi.fn()
}));
vi.mock('../../../../src/services/gardenInputs.service', () => ({
  getGardenInputCatalog: vi.fn()
}));
vi.mock('../../../../src/services/anomalies.service', () => ({
  getAnomalyCatalogSummaries: vi.fn()
}));
vi.mock('../../../../src/services/plants.service', () => ({
  searchPlants: vi.fn()
}));

const mockedRead = vi.mocked(getCultivationLogEntry);

function apiError(status: number, errors?: Record<string, string>) {
  return new ApiError('server text', status, errors);
}

beforeEach(() => {
  setUpLogForm();
});

async function fillWatering() {
  const form = renderLogForm();
  await form.choose('Bancal', 'Bancal norte · Huerto Norte');
  await form.choose('Labor', 'Riego');
  await form.user.type(
    within(form.dialog).getByLabelText('Litros (opcional)'),
    '3'
  );
  await form.user.type(
    within(form.dialog).getByLabelText('Notas (opcional)'),
    'Al atardecer'
  );
  return form;
}

function writtenValues(dialog: HTMLElement) {
  return {
    bed: within(dialog).getByRole('combobox', { name: 'Bancal' }),
    type: within(dialog).getByRole('combobox', { name: 'Labor' }),
    liters: within(dialog).getByLabelText('Litros (opcional)'),
    notes: within(dialog).getByLabelText('Notas (opcional)')
  };
}

describe('LogFormDialog errors', () => {
  it.each<[string, () => void, string]>([
    [
      'a rejected field',
      () =>
        formMocks.record.mockRejectedValue(
          apiError(400, { 'details.amountLiters': 'x' })
        ),
      'Revisa estos datos: litros.'
    ],
    [
      'a missing bed',
      () => formMocks.record.mockRejectedValue(apiError(404)),
      'Ese bancal ya no está disponible. Elige otro.'
    ],
    [
      'an entry recorded with other data',
      () => {
        formMocks.record.mockRejectedValue(apiError(409));
        mockedRead.mockResolvedValue(buildWateringEntry({ notes: 'Otra' }));
      },
      'La labor ya se anotó con los datos de antes. Para cambiarla, bórrala y anótala otra vez.'
    ],
    [
      'a server failure',
      () => formMocks.record.mockRejectedValue(apiError(500)),
      'No sabemos si la labor se ha guardado. Vuelve a guardar: no se duplicará.'
    ],
    [
      'a lost connection',
      () =>
        formMocks.record.mockRejectedValue(
          new NetworkError(new TypeError('offline'))
        ),
      'No sabemos si la labor se ha guardado. Vuelve a guardar: no se duplicará.'
    ]
  ])('explains %s and keeps what was written', async (_case, arrange, text) => {
    arrange();
    const { dialog, save, onSaved } = await fillWatering();

    await save();

    expect(await screen.findAllByText(text)).not.toHaveLength(0);
    const fields = writtenValues(dialog);
    expect(fields.bed).toHaveDisplayValue('Bancal norte · Huerto Norte');
    expect(fields.type).toHaveDisplayValue('Riego');
    expect(fields.liters).toHaveValue('3');
    expect(fields.notes).toHaveValue('Al atardecer');
    expect(onSaved).not.toHaveBeenCalled();
    expect(dialog).toBeInTheDocument();
  });

  it('does not close with Escape while it is saving', async () => {
    formMocks.record.mockReturnValue(new Promise(() => {}));
    const { dialog, onClose, save, user } = await fillWatering();

    await save();
    await user.keyboard('{Escape}');

    expect(onClose).not.toHaveBeenCalled();
    expect(dialog).toBeInTheDocument();
  });

  it('shows the error of the server next to its field and focuses it', async () => {
    formMocks.record.mockRejectedValue(
      apiError(400, { 'details.amountLiters': 'x' })
    );
    const { dialog, save } = await fillWatering();

    await save();

    const liters = within(dialog).getByLabelText('Litros (opcional)');
    await waitFor(() => expect(liters).toHaveFocus());
    expect(liters).toHaveAttribute('aria-invalid', 'true');
    expect(liters).toHaveAccessibleDescription(
      'Revisa el número: tiene que ser mayor que 0.'
    );
  });

  it('shows a rejected kind of pruning next to its field', async () => {
    formMocks.record.mockRejectedValue(apiError(400, { 'details.kind': 'x' }));
    const { choose, dialog, save } = renderLogForm();
    await choose('Bancal', 'Bancal norte · Huerto Norte');
    await choose('Labor', 'Poda');

    await save();

    const kind = within(dialog).getByRole('combobox', {
      name: 'Clase (opcional)'
    });
    await waitFor(() => expect(kind).toHaveFocus());
    expect(kind).toHaveAccessibleDescription(
      'Revisa la clase de poda elegida.'
    );
  });
});
