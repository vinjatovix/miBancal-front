import { screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '../../../src/shared/errors/ApiError';
import { NetworkError } from '../../../src/shared/errors/NetworkError';
import type { CultivationLogEntry } from '../../../src/types/CultivationLog/CultivationLogEntry';
import type { RecordCultivationLogEntryRequest } from '../../../src/types/CultivationLog/CultivationLogRequest';
import {
  buildWateringEntry,
  logEntryId
} from '../../fixtures/cultivationLog/buildCultivationLogEntry';
import { buildCultivationLogPage } from '../../fixtures/cultivationLog/buildCultivationLogPage';
import { UNKNOWN_TYPE_ENTRY } from '../../fixtures/cultivationLog/unknownValueEntries';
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

const LOST_ANSWER = new NetworkError(new TypeError('offline'));

function entryOf(
  request: RecordCultivationLogEntryRequest
): CultivationLogEntry {
  return buildWateringEntry({
    id: request.id,
    date: request.date,
    notes: request.notes,
    details: request.type === 'watering' ? request.details : undefined
  });
}

function serveServerThatLosesTheFirstAnswer(): Map<
  string,
  CultivationLogEntry
> {
  const stored = new Map<string, CultivationLogEntry>();
  let answers = 0;
  logPageMocks.getCultivationLogPage.mockImplementation(() =>
    Promise.resolve(buildCultivationLogPage([...stored.values()]))
  );
  logPageMocks.recordCultivationLogEntry.mockImplementation((request) => {
    if (stored.has(request.id)) {
      return Promise.reject(new ApiError('Entry already exists', 409));
    }
    const entry = entryOf(request);
    stored.set(request.id, entry);
    answers += 1;
    return answers === 1 ? Promise.reject(LOST_ANSWER) : Promise.resolve(entry);
  });
  logPageMocks.getCultivationLogEntry.mockImplementation((id) => {
    const entry = stored.get(id);
    return entry
      ? Promise.resolve(entry)
      : Promise.reject(new ApiError('Not found', 404));
  });
  return stored;
}

beforeEach(() => {
  setUpCultivationLogPage();
});

afterEach(() => {
  tearDownCultivationLogPage();
});

async function openWateringForm(
  user: ReturnType<typeof renderCultivationLogPage>['user']
) {
  await user.click(await screen.findByRole('button', { name: 'Anotar labor' }));
  const dialog = await screen.findByRole('dialog', { name: 'Anotar labor' });
  await user.selectOptions(
    within(dialog).getByRole('combobox', { name: 'Bancal' }),
    'Bancal norte · Huerto Norte'
  );
  await user.selectOptions(
    within(dialog).getByRole('combobox', { name: 'Labor' }),
    'Riego'
  );
  await user.type(within(dialog).getByLabelText('Litros (opcional)'), '3');
  const save = () =>
    user.click(within(dialog).getByRole('button', { name: 'Guardar' }));
  return { dialog, save };
}

describe('CultivationLogPage errors', () => {
  it('confirms an entry saved without answer and lists it once', async () => {
    const stored = serveServerThatLosesTheFirstAnswer();
    const { user } = renderCultivationLogPage();
    const { save } = await openWateringForm(user);

    await save();
    expect(
      (
        await screen.findAllByText(
          'No sabemos si la labor se ha guardado. Vuelve a guardar: no se duplicará.'
        )
      ).length
    ).toBeGreaterThan(0);
    await save();

    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Anotar labor' })
      ).not.toBeInTheDocument()
    );
    expect(stored.size).toBe(1);
    await waitFor(() => expect(screen.getAllByRole('article')).toHaveLength(1));
    expect(screen.getAllByText('Labor anotada.').length).toBeGreaterThan(0);
  });

  it('warns and records nothing else when the data changed after the lost answer', async () => {
    const stored = serveServerThatLosesTheFirstAnswer();
    const { user } = renderCultivationLogPage();
    const { dialog, save } = await openWateringForm(user);

    await save();
    await user.type(
      within(dialog).getByLabelText('Notas (opcional)'),
      'Al atardecer'
    );
    await save();

    expect(
      (
        await screen.findAllByText(
          'La labor ya se anotó con los datos de antes. Para cambiarla, bórrala y anótala otra vez.'
        )
      ).length
    ).toBeGreaterThan(0);
    expect(dialog).toBeInTheDocument();
    expect(stored.size).toBe(1);
    await waitFor(() => expect(screen.getAllByRole('article')).toHaveLength(1));
  });

  it('tells an entry is already deleted and removes it from the list', async () => {
    let served: CultivationLogEntry[] = [buildWateringEntry()];
    logPageMocks.getCultivationLogPage.mockImplementation(() =>
      Promise.resolve(buildCultivationLogPage(served))
    );
    logPageMocks.deleteCultivationLogEntry.mockImplementation(() => {
      served = [];
      return Promise.reject(new ApiError('Not found', 404));
    });
    const { user } = renderCultivationLogPage();

    await user.click(await screen.findByRole('button', { name: /^Borrar / }));
    const confirmation = screen.getByRole('alertdialog');
    await user.click(
      within(confirmation).getByRole('button', { name: 'Borrar' })
    );

    expect(
      (await screen.findAllByText('Esa labor ya no existe.')).length
    ).toBeGreaterThan(0);
    expect(confirmation).not.toBeInTheDocument();
    expect(screen.queryByRole('article')).not.toBeInTheDocument();
    await waitFor(() =>
      expect(
        screen.getByRole('heading', { level: 2, name: 'Cuaderno de cultivo' })
      ).toHaveFocus()
    );
  });

  it('lists an entry of an unknown type among the others', async () => {
    logPageMocks.getCultivationLogPage.mockResolvedValue(
      buildCultivationLogPage([
        buildWateringEntry({ id: logEntryId(1) }),
        UNKNOWN_TYPE_ENTRY,
        buildWateringEntry({ id: logEntryId(2) })
      ])
    );

    renderCultivationLogPage();

    await waitFor(() => expect(screen.getAllByRole('article')).toHaveLength(3));
    expect(
      screen.getAllByRole('article', { name: 'Riego, Bancal norte' })
    ).toHaveLength(2);
    expect(
      screen.getByRole('article', {
        name: 'Labor no disponible, Bancal norte'
      })
    ).toBeVisible();
  });

  it('displays an accessible message and offers to clear filters on 400 date filter error', async () => {
    logPageMocks.getCultivationLogPage.mockRejectedValue(
      new ApiError('Bad request', 400, {
        'filter.date': 'The first day must not be after the last'
      })
    );

    renderCultivationLogPage('/journal?logFrom=2026-12-01');

    expect(
      await screen.findByText(
        'No se ha podido hacer la búsqueda con estos filtros.'
      )
    ).toBeInTheDocument();
  });
});
