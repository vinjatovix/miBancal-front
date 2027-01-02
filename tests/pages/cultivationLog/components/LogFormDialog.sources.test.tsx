import { screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { LOG_GARDEN_STATUSES } from '../../../../src/pages/cultivationLog/utils/logGarden';
import {
  LOG_BEAN_ID,
  LOG_BED_ID,
  LOG_RETIRED_CROP_ID
} from '../../../fixtures/cultivationLog/buildCultivationLogEntry';
import { buildLogGardenState } from '../../../fixtures/cultivationLog/buildLogGarden';
import { buildCropHistoryEntry } from '../../../fixtures/plantInstances/buildCropHistoryEntry';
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

beforeEach(() => {
  setUpLogForm();
});

describe('LogFormDialog sources', () => {
  it('offers retired crops, hides discarded ones and stops at their last day', async () => {
    const garden = buildLogGardenState(
      {},
      {
        kept: [buildCropHistoryEntry()],
        discarded: [
          buildCropHistoryEntry({
            plantInstanceId: 'thinned',
            endReason: 'thinned'
          })
        ]
      }
    );
    const { choose, dialog, field, save, user } = renderLogForm(garden);
    await user.click(within(dialog).getByRole('radio', { name: 'Una planta' }));
    await choose('Bancal', 'Bancal norte · Huerto Norte');

    const retired = within(field('Cultivo')).getByRole('group', {
      name: 'Retirados'
    });
    expect(within(retired).getAllByRole('option')).toHaveLength(1);
    await choose('Cultivo', 'Judía · sembrado el 3 de abril');
    await choose('Labor', 'Riego');
    const day = within(dialog).getByLabelText('Día');
    await user.clear(day);
    await user.type(day, '2026-07-11');
    await save();

    expect(day).toHaveAccessibleDescription(
      'Ese día el cultivo ya no estaba en el bancal. Su último día fue el 10 de julio.'
    );
    expect(garden.cropsById.get(LOG_RETIRED_CROP_ID)?.isOffered).toBe(true);
  });

  it('records the whole bed when it has no crops to offer', async () => {
    const { choose, dialog, user } = renderLogForm();
    await user.click(within(dialog).getByRole('radio', { name: 'Una planta' }));

    await choose('Bancal', 'Bancal sur · Huerto Norte');
    await user.click(
      within(dialog).getByRole('button', { name: 'Anotar en todo el bancal' })
    );

    expect(
      within(dialog).getByRole('radio', { name: 'Todo el bancal' })
    ).toBeChecked();
  });

  it('does not say a bed has no crops while its retired crops failed', async () => {
    const { choose, dialog, user } = renderLogForm(
      buildLogGardenState({ historyError: new Error('boom') })
    );
    await user.click(within(dialog).getByRole('radio', { name: 'Una planta' }));

    await choose('Bancal', 'Bancal sur · Huerto Norte');

    expect(
      within(dialog).queryByText('Este bancal no tiene cultivos para elegir.')
    ).not.toBeInTheDocument();
    expect(
      within(dialog).getByText('No hemos podido cargar los cultivos retirados.')
    ).toBeInTheDocument();
  });

  it('waits for the beds', () => {
    const { field } = renderLogForm(
      buildLogGardenState({ status: LOG_GARDEN_STATUSES.loading, beds: [] })
    );

    expect(field('Bancal')).toBeDisabled();
    expect(field('Bancal')).toHaveDisplayValue('Cargando…');
  });

  it.each([
    [
      'beds',
      {
        status: LOG_GARDEN_STATUSES.error,
        bedsError: new Error('boom')
      } as const,
      'No hemos podido cargar tus bancales.'
    ],
    [
      'history',
      { historyError: new Error('boom') } as const,
      'No hemos podido cargar los cultivos retirados.'
    ]
  ])('offers to retry the %s', async (_label, state, text) => {
    const retry = vi.fn();
    const { dialog, user } = renderLogForm(
      buildLogGardenState({ ...state, retryBeds: retry, retryHistory: retry })
    );
    await user.click(within(dialog).getByRole('radio', { name: 'Una planta' }));

    expect(within(dialog).getByText(text)).toBeInTheDocument();
    await user.click(
      within(dialog).getByRole('button', { name: 'Reintentar' })
    );

    expect(retry).toHaveBeenCalledTimes(1);
  });

  it.each([
    [
      'products',
      'Abonado',
      'getGardenInputCatalog',
      'No hemos podido cargar los productos.'
    ],
    [
      'anomalies',
      'Recuperación',
      'getAnomalyCatalogSummaries',
      'No hemos podido cargar las anomalías.'
    ]
  ] as const)('offers to retry the %s', async (_label, type, mock, text) => {
    formMocks[mock].mockRejectedValueOnce(new Error('boom'));
    const { choose, dialog, user } = renderLogForm();
    await choose('Labor', type);

    await user.click(
      await within(dialog).findByRole('button', { name: 'Reintentar' })
    );

    await waitFor(() =>
      expect(within(dialog).queryByText(text)).not.toBeInTheDocument()
    );
    expect(formMocks[mock]).toHaveBeenCalledTimes(2);
  });

  it('records a fertilization with a free name while the products fail', async () => {
    formMocks.getGardenInputCatalog.mockRejectedValue(new Error('boom'));
    const { choose, dialog, save, user } = renderLogForm();
    await choose('Bancal', 'Bancal norte · Huerto Norte');
    await choose('Labor', 'Abonado');
    await within(dialog).findByText('No hemos podido cargar los productos.');
    await user.type(
      within(dialog).getByRole('textbox', { name: 'Otro producto' }),
      'Humus'
    );
    await choose('Método', 'Al suelo');

    await save();

    await waitFor(() => expect(formMocks.record).toHaveBeenCalledTimes(1));
    expect(formMocks.record.mock.calls[0][0]).toMatchObject({
      scope: 'bed',
      bedId: LOG_BED_ID,
      type: 'fertilization',
      details: { product: { name: 'Humus' }, method: 'soil' }
    });
  });

  it('records the species chosen for a bed harvest', async () => {
    const { choose, save, onSaved } = renderLogForm(
      buildLogGardenState({}, { kept: [buildCropHistoryEntry()] })
    );
    await choose('Bancal', 'Bancal norte · Huerto Norte');
    await choose('Labor', 'Cosecha');
    await choose('Especie', 'Judía');

    await save();

    await waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1));
    expect(formMocks.record.mock.calls[0][0]).toMatchObject({
      plantId: LOG_BEAN_ID,
      type: 'harvest'
    });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('waits for the species of a bed harvest after the beds fail', async () => {
    const { choose, field } = renderLogForm(
      buildLogGardenState(
        {
          status: LOG_GARDEN_STATUSES.error,
          bedsError: new Error('boom'),
          arePlantsLoading: true
        },
        { beds: [] }
      )
    );

    await choose('Labor', 'Cosecha');

    expect(field('Especie')).toBeDisabled();
    expect(field('Especie')).toHaveDisplayValue('Cargando…');
  });
});
