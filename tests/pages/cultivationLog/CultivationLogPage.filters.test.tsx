import { screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '../../../src/shared/errors/ApiError';
import {
  buildHarvestEntry,
  buildSeedlingPlantingEntry,
  buildTransplantSetEntry,
  buildWateringEntry,
  LOG_BED_ID,
  LOG_CROP_ID,
  logEntryId
} from '../../fixtures/cultivationLog/buildCultivationLogEntry';
import { LOG_TYPES } from '../../../src/types/CultivationLog/cultivationLogValues';
import { buildCultivationLogPage } from '../../fixtures/cultivationLog/buildCultivationLogPage';
import { buildCropHistoryEntry } from '../../fixtures/plantInstances/buildCropHistoryEntry';
import { logPanel } from '../journal/journalPageHarness';
import {
  logPageMocks,
  renderCultivationLogPage,
  setUpCultivationLogPage,
  tearDownCultivationLogPage
} from './cultivationLogPageHarness';

vi.mock('../../../src/services/cultivationLog.service', () => ({
  getCultivationLogPage: vi.fn(),
  getCultivationLogEntry: vi.fn(),
  recordCultivationLogEntry: vi.fn(),
  deleteCultivationLogEntry: vi.fn(),
  getLogDeletionPreview: vi.fn()
}));
vi.mock('../../../src/services/reminders.service', () => ({
  getReminderPage: vi.fn(),
  getReminder: vi.fn(),
  createReminder: vi.fn(),
  updateReminder: vi.fn(),
  deleteReminder: vi.fn()
}));
vi.mock('../../../src/services/beds.service', () => ({ getBedList: vi.fn() }));
vi.mock('../../../src/services/locations.service', () => ({
  getAllLocations: vi.fn()
}));
vi.mock('../../../src/services/cropHistory.service', () => ({
  getCropHistory: vi.fn()
}));
vi.mock('../../../src/services/plants.service', () => ({
  getPlantSummariesByIds: vi.fn(),
  getPlantsByIds: vi.fn(),
  searchPlants: vi.fn()
}));
vi.mock('../../../src/services/gardenInputs.service', () => ({
  getGardenInputCatalog: vi.fn()
}));
vi.mock('../../../src/services/anomalies.service', () => ({
  getAnomalyCatalogSummaries: vi.fn(),
  getAnomalySummariesBySlugs: vi.fn()
}));

const NOT_GERMINATED_CROP_ID = '5b1d6f2e-8c3a-4e7b-9f10-2a3b4c5d6e7f';

function lastRequest() {
  return logPageMocks.getCultivationLogPage.mock.lastCall?.[0];
}

beforeEach(() => {
  setUpCultivationLogPage();
});

afterEach(() => {
  tearDownCultivationLogPage();
});

describe('CultivationLogPage filters', () => {
  it('asks for each filter and for type and crop together', async () => {
    const { user, probe } = renderCultivationLogPage();
    await screen.findByText('Aún no has anotado ninguna labor.');
    const filters = within(logPanel()).getByRole('region', {
      name: 'Filtros del cuaderno'
    });

    await user.selectOptions(
      within(filters).getByRole('combobox', { name: 'Tipo de labor' }),
      'Cosecha'
    );
    await waitFor(() =>
      expect(lastRequest()).toEqual({ type: 'harvest', cursor: undefined })
    );

    await user.selectOptions(
      within(filters).getByRole('combobox', { name: 'Cultivo' }),
      'Tomate · Cherry · sembrado el 3 de abril · Bancal norte'
    );
    await waitFor(() =>
      expect(lastRequest()).toEqual({
        type: 'harvest',
        plantInstanceId: LOG_CROP_ID,
        cursor: undefined
      })
    );
    expect(probe.search).toBe(`?logType=harvest&logCrop=${LOG_CROP_ID}`);
  });

  it('lists only the plantings of bought seedlings when asked for them', async () => {
    const entries = [
      buildTransplantSetEntry({ id: logEntryId(1) }),
      buildSeedlingPlantingEntry({ id: logEntryId(2) })
    ];
    logPageMocks.getCultivationLogPage.mockImplementation(({ type }) =>
      Promise.resolve(
        buildCultivationLogPage(
          entries.filter((entry) => !type || entry.type === type)
        )
      )
    );
    const { user } = renderCultivationLogPage();
    await waitFor(() =>
      expect(within(logPanel()).getAllByRole('article')).toHaveLength(2)
    );

    await user.selectOptions(
      within(logPanel()).getByRole('combobox', { name: 'Tipo de labor' }),
      'Trasplante desde vivero'
    );

    await waitFor(() =>
      expect(lastRequest()).toEqual({
        type: LOG_TYPES.seedlingPlanting,
        cursor: undefined
      })
    );
    await waitFor(() =>
      expect(within(logPanel()).getAllByRole('article')).toHaveLength(1)
    );
    expect(within(logPanel()).getByRole('article')).toHaveAccessibleName(
      /^Trasplante desde vivero, /
    );
  });

  it('queries plant filter with filter[plantInstanceId][eq] without restricting scope', async () => {
    const { user } = renderCultivationLogPage();
    await screen.findByText('Aún no has anotado ninguna labor.');
    const filters = within(logPanel()).getByRole('region', {
      name: 'Filtros del cuaderno'
    });
    const cropSelect = within(filters).getByRole('combobox', {
      name: 'Cultivo'
    });
    await within(cropSelect).findByRole('option', {
      name: /Tomate · Cherry/
    });

    await user.selectOptions(
      cropSelect,
      'Tomate · Cherry · sembrado el 3 de abril · Bancal norte'
    );

    await waitFor(() => {
      const request = lastRequest();
      expect(request).toBeDefined();
      expect(request?.plantInstanceId).toBe(LOG_CROP_ID);
      expect(request?.scope).toBeUndefined();
    });
  });

  it('keeps the filters and the entries of the address', async () => {
    logPageMocks.getCultivationLogPage.mockResolvedValue(
      buildCultivationLogPage([buildHarvestEntry()])
    );

    renderCultivationLogPage(`/journal?logType=harvest&bed=${LOG_BED_ID}`);

    expect(await within(logPanel()).findByRole('article')).toBeInTheDocument();
    expect(lastRequest()).toEqual({
      type: 'harvest',
      bedId: LOG_BED_ID,
      cursor: undefined
    });
    expect(
      within(logPanel()).getByRole('combobox', { name: 'Tipo de labor' })
    ).toHaveDisplayValue('Cosecha');
  });

  it('asks for the first page again after a change with two pages loaded', async () => {
    logPageMocks.getCultivationLogPage
      .mockResolvedValueOnce(
        buildCultivationLogPage([buildWateringEntry()], 'cursor-2')
      )
      .mockResolvedValueOnce(
        buildCultivationLogPage([buildHarvestEntry({ id: logEntryId(2) })])
      );
    const { user } = renderCultivationLogPage();
    await user.click(await screen.findByRole('button', { name: 'Cargar más' }));
    await waitFor(() => expect(lastRequest()).toEqual({ cursor: 'cursor-2' }));

    await user.selectOptions(
      within(logPanel()).getByRole('combobox', { name: 'Tipo de labor' }),
      'Riego'
    );

    await waitFor(() =>
      expect(lastRequest()).toEqual({ type: 'watering', cursor: undefined })
    );
  });

  it('shows the whole log and cleans an address it cannot use', async () => {
    const { probe } = renderCultivationLogPage('/journal?logType=xxx&bed=123');

    await screen.findByText('Aún no has anotado ninguna labor.');
    expect(probe.search).toBe('');
    expect(lastRequest()).toEqual({ cursor: undefined });
  });

  it('filters by a crop that did not germinate', async () => {
    renderCultivationLogPage(`/journal?logCrop=${NOT_GERMINATED_CROP_ID}`);

    await screen.findByText('Ninguna labor cumple estos filtros.');
    expect(lastRequest()).toEqual({
      plantInstanceId: NOT_GERMINATED_CROP_ID,
      cursor: undefined
    });
  });

  it('offers to clear the filters the server rejects', async () => {
    logPageMocks.getCultivationLogPage.mockImplementation((request) =>
      request.type
        ? Promise.reject(new ApiError('Bad request', 400))
        : Promise.resolve(buildCultivationLogPage([]))
    );
    const { user, probe } = renderCultivationLogPage(
      '/journal?logType=harvest'
    );

    expect(await within(logPanel()).findByRole('alert')).toHaveTextContent(
      'No se ha podido hacer la búsqueda con estos filtros.'
    );
    const clearButtons = within(logPanel()).getAllByRole('button', {
      name: 'Quitar filtros'
    });
    expect(clearButtons).toHaveLength(2);
    await user.click(clearButtons[1]);

    expect(
      await screen.findByText('Aún no has anotado ninguna labor.')
    ).toBeInTheDocument();
    expect(probe.search).toBe('');
  });

  it('names the crop of the address that did not germinate', async () => {
    logPageMocks.getCropHistory.mockImplementation((_bedIds, kind) =>
      Promise.resolve(
        kind === 'discarded'
          ? [
              buildCropHistoryEntry({
                plantInstanceId: NOT_GERMINATED_CROP_ID,
                endReason: 'not_germinated'
              })
            ]
          : []
      )
    );

    renderCultivationLogPage(`/journal?logCrop=${NOT_GERMINATED_CROP_ID}`);

    await screen.findByText('Ninguna labor cumple estos filtros.');
    await waitFor(() =>
      expect(
        within(logPanel()).getByRole('combobox', { name: 'Cultivo' })
      ).toHaveDisplayValue('Judía · sembrado el 3 de abril')
    );
  });

  it('keeps the filters after recording an entry that does not match them', async () => {
    const { user, probe } = renderCultivationLogPage(
      '/journal?logType=harvest'
    );
    await user.click(
      await within(logPanel()).findByRole('button', { name: 'Anotar labor' })
    );
    const dialog = await screen.findByRole('dialog', { name: 'Anotar labor' });
    await user.selectOptions(
      within(dialog).getByRole('combobox', { name: 'Bancal' }),
      'Bancal norte · Huerto Norte'
    );
    await user.selectOptions(
      within(dialog).getByRole('combobox', { name: 'Labor' }),
      'Riego'
    );

    await user.click(within(dialog).getByRole('button', { name: 'Guardar' }));

    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Anotar labor' })
      ).not.toBeInTheDocument()
    );
    expect(probe.search).toBe('?logType=harvest');
    expect(lastRequest()).toEqual({ type: 'harvest', cursor: undefined });
  });
});
