import { screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { CultivationLogEntry } from '../../../src/types/CultivationLog/CultivationLogEntry';
import type { RecordCultivationLogEntryRequest } from '../../../src/types/CultivationLog/CultivationLogRequest';
import {
  LOG_SCOPES,
  LOG_TYPES
} from '../../../src/types/CultivationLog/cultivationLogValues';
import {
  buildHarvestEntry,
  buildStakingEntry,
  LOG_BED_ID,
  LOG_CROP_ID,
  LOG_TOMATO_ID
} from '../../fixtures/cultivationLog/buildCultivationLogEntry';
import { buildCultivationLogPage } from '../../fixtures/cultivationLog/buildCultivationLogPage';
import {
  buildLogBed,
  buildLogCropInstance
} from '../../fixtures/cultivationLog/buildLogGarden';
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

type RecordedEntryBuilder = (
  request: RecordCultivationLogEntryRequest
) => CultivationLogEntry;

const buildRecordedHarvest: RecordedEntryBuilder = (request) =>
  buildHarvestEntry({
    id: request.id,
    date: request.date,
    ...(request.type === 'harvest' && request.details
      ? { details: request.details }
      : { details: undefined })
  });

const buildRecordedStaking: RecordedEntryBuilder = (request) => {
  const plantInstanceIds =
    'plantInstanceIds' in request ? request.plantInstanceIds : [];
  return buildStakingEntry({
    id: request.id,
    date: request.date,
    scope: request.scope,
    plantInstanceIds,
    cropsSnapshot: plantInstanceIds.map((plantInstanceId) => ({
      plantInstanceId,
      plantId: LOG_TOMATO_ID
    }))
  });
};

function serveRecordedEntries(buildEntry: RecordedEntryBuilder): void {
  const stored: CultivationLogEntry[] = [];
  logPageMocks.getCultivationLogPage.mockImplementation(() =>
    Promise.resolve(buildCultivationLogPage([...stored].reverse()))
  );
  logPageMocks.recordCultivationLogEntry.mockImplementation(
    (request: RecordCultivationLogEntryRequest) => {
      const entry = buildEntry(request);
      stored.push(entry);
      return Promise.resolve(entry);
    }
  );
}

beforeEach(() => {
  setUpCultivationLogPage();
});

afterEach(() => {
  tearDownCultivationLogPage();
});

async function recordHarvest(
  user: ReturnType<typeof renderCultivationLogPage>['user'],
  date: string,
  grams: string
): Promise<void> {
  await user.click(screen.getByRole('button', { name: 'Anotar labor' }));
  const dialog = await screen.findByRole('dialog', { name: 'Anotar labor' });
  await user.click(within(dialog).getByRole('radio', { name: 'Una planta' }));
  await user.selectOptions(
    within(dialog).getByRole('combobox', { name: 'Bancal' }),
    'Bancal norte · Huerto Norte'
  );
  await user.selectOptions(
    within(dialog).getByRole('combobox', { name: 'Cultivo' }),
    'Tomate · Cherry · sembrado el 3 de abril'
  );
  await user.selectOptions(
    within(dialog).getByRole('combobox', { name: 'Labor' }),
    'Cosecha'
  );
  const day = within(dialog).getByLabelText('Día');
  await user.clear(day);
  await user.type(day, date);
  if (grams) {
    await user.type(
      within(dialog).getByRole('textbox', { name: 'Gramos (opcional)' }),
      grams
    );
  }
  await user.click(within(dialog).getByRole('button', { name: 'Guardar' }));
  await waitFor(() =>
    expect(
      screen.queryByRole('dialog', { name: 'Anotar labor' })
    ).not.toBeInTheDocument()
  );
}

describe('CultivationLogPage recording', () => {
  it('records three harvests of the same crop on three days', async () => {
    serveRecordedEntries(buildRecordedHarvest);
    const { user } = renderCultivationLogPage();
    await screen.findByText('Aún no has anotado ninguna labor.');

    await recordHarvest(user, '2026-12-09', '800');
    await recordHarvest(user, '2026-12-08', '');
    await recordHarvest(user, '2026-12-01', '1200');

    expect(
      (await screen.findAllByText('Labor anotada.')).length
    ).toBeGreaterThan(0);
    await waitFor(() =>
      expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(3)
    );
    const yesterday = screen.getByRole('list', { name: 'Ayer' });
    expect(within(yesterday).getByText('sin cantidad')).toBeInTheDocument();
    expect(
      logPageMocks.recordCultivationLogEntry.mock.calls.map(
        ([request]) => request
      )
    ).toEqual([
      expect.objectContaining({
        scope: 'instance',
        plantInstanceId: LOG_CROP_ID,
        details: { yieldGrams: 800 }
      }),
      expect.not.objectContaining({ details: expect.anything() }),
      expect.objectContaining({ details: { yieldGrams: 1200 } })
    ]);
    expect(logPageMocks.getBedList).toHaveBeenCalledTimes(1);
  });

  it('records the staking of three plants of a crop as one entry', async () => {
    const plantIds = [LOG_CROP_ID, 'second-tomato', 'third-tomato'];
    logPageMocks.getBedList.mockResolvedValue([
      buildLogBed({
        plantInstances: plantIds.map((id) => buildLogCropInstance({ id }))
      })
    ]);
    serveRecordedEntries(buildRecordedStaking);
    const { user } = renderCultivationLogPage();
    await screen.findByText('Aún no has anotado ninguna labor.');
    await user.click(screen.getByRole('button', { name: 'Anotar labor' }));
    const dialog = await screen.findByRole('dialog', { name: 'Anotar labor' });
    const choose = (name: string, option: string) =>
      user.selectOptions(
        within(dialog).getByRole('combobox', { name }),
        option
      );

    await user.click(within(dialog).getByRole('radio', { name: 'Un cultivo' }));
    await choose('Bancal', 'Bancal norte · Huerto Norte');
    await choose('Cultivo', 'Tomate · Cherry · 3 plantas');
    await choose('Labor', 'Entutorado');
    await user.click(within(dialog).getByRole('button', { name: 'Guardar' }));

    const entry = await screen.findByRole('article');
    expect(entry).toHaveAccessibleName(/^Entutorado/);
    expect(entry).toHaveTextContent('Tomate · 3 plantas');
    expect(screen.getAllByRole('article')).toHaveLength(1);
    expect(
      logPageMocks.recordCultivationLogEntry.mock.calls.map(
        ([request]) => request
      )
    ).toEqual([
      expect.objectContaining({
        type: LOG_TYPES.staking,
        scope: LOG_SCOPES.crops,
        bedId: LOG_BED_ID,
        plantInstanceIds: plantIds
      })
    ]);
  });

  it('keeps «Anotar labor» when the beds fail', async () => {
    logPageMocks.getBedList.mockRejectedValue(new Error('boom'));

    renderCultivationLogPage();

    await screen.findByText('Aún no has anotado ninguna labor.');
    expect(
      screen.getByRole('button', { name: 'Anotar labor' })
    ).toBeInTheDocument();
  });

  it('hides «Anotar labor» without beds', async () => {
    logPageMocks.getBedList.mockResolvedValue([]);

    renderCultivationLogPage();

    await screen.findByRole('link', { name: 'Ir a mis ubicaciones' });
    expect(
      screen.queryByRole('button', { name: 'Anotar labor' })
    ).not.toBeInTheDocument();
  });

  it('opens the form from the empty log and gives the focus back', async () => {
    const { user } = renderCultivationLogPage();
    const opener = await screen.findByRole('button', {
      name: 'Anotar la primera labor'
    });

    await user.click(opener);
    const dialog = await screen.findByRole('dialog', { name: 'Anotar labor' });
    await user.click(within(dialog).getByRole('button', { name: 'Cancelar' }));

    await waitFor(() => expect(opener).toHaveFocus());
  });
});
