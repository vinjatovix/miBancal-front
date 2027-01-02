import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  buildWateringEntry,
  LOG_BED_ID
} from '../../fixtures/cultivationLog/buildCultivationLogEntry';
import { buildCultivationLogPage } from '../../fixtures/cultivationLog/buildCultivationLogPage';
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

type KeyboardUser = ReturnType<typeof renderCultivationLogPage>['user'];

const MAX_TABS = 60;

async function tabTo(user: KeyboardUser, target: HTMLElement): Promise<void> {
  for (
    let tabs = 0;
    tabs < MAX_TABS && document.activeElement !== target;
    tabs++
  ) {
    await user.tab();
  }
  expect(target).toHaveFocus();
}

function chooseInFocusedSelect(value: string): void {
  const select = document.activeElement;
  if (!(select instanceof HTMLSelectElement)) {
    throw new Error('The focus is not on a select');
  }
  fireEvent.change(select, { target: { value } });
}

beforeEach(() => {
  setUpCultivationLogPage();
});

afterEach(() => {
  tearDownCultivationLogPage();
});

describe('CultivationLogPage with the keyboard', () => {
  it('records an entry without the mouse', async () => {
    logPageMocks.recordCultivationLogEntry.mockResolvedValue(
      buildWateringEntry()
    );
    const { user } = renderCultivationLogPage();

    await tabTo(
      user,
      await screen.findByRole('button', { name: 'Anotar labor' })
    );
    await user.keyboard('{Enter}');
    const dialog = await screen.findByRole('dialog', { name: 'Anotar labor' });
    await tabTo(user, within(dialog).getByRole('combobox', { name: 'Bancal' }));
    chooseInFocusedSelect(LOG_BED_ID);
    await tabTo(user, within(dialog).getByRole('combobox', { name: 'Labor' }));
    chooseInFocusedSelect('watering');
    await tabTo(user, within(dialog).getByRole('button', { name: 'Guardar' }));
    await user.keyboard('{Enter}');

    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Anotar labor' })
      ).not.toBeInTheDocument()
    );
    expect(logPageMocks.recordCultivationLogEntry).toHaveBeenCalledWith(
      expect.objectContaining({
        scope: 'bed',
        bedId: LOG_BED_ID,
        type: 'watering'
      })
    );
  });

  it('filters the log without the mouse', async () => {
    const { user, probe } = renderCultivationLogPage();
    await screen.findByText('Aún no has anotado ninguna labor.');
    const filters = screen.getByRole('region', {
      name: 'Filtros del cuaderno'
    });

    await tabTo(
      user,
      within(filters).getByRole('combobox', { name: 'Tipo de labor' })
    );
    chooseInFocusedSelect('harvest');

    await waitFor(() => expect(probe.search).toBe('?logType=harvest'));
  });

  it('deletes an entry without the mouse', async () => {
    const entry = buildWateringEntry();
    logPageMocks.getCultivationLogPage.mockResolvedValue(
      buildCultivationLogPage([entry])
    );
    logPageMocks.deleteCultivationLogEntry.mockImplementation(() => {
      logPageMocks.getCultivationLogPage.mockResolvedValue(
        buildCultivationLogPage([])
      );
      return Promise.resolve();
    });
    const { user } = renderCultivationLogPage();

    await tabTo(user, await screen.findByRole('button', { name: /^Borrar / }));
    await user.keyboard('{Enter}');
    const confirmation = screen.getByRole('alertdialog', {
      name: '¿Borrar esta labor?'
    });
    await tabTo(
      user,
      within(confirmation).getByRole('button', { name: 'Borrar' })
    );
    await user.keyboard('{Enter}');

    await waitFor(() =>
      expect(logPageMocks.deleteCultivationLogEntry).toHaveBeenCalledWith(
        entry.id,
        { reopensReminders: false }
      )
    );
    await waitFor(() =>
      expect(
        screen.getByRole('heading', { level: 2, name: 'Cuaderno de cultivo' })
      ).toHaveFocus()
    );
  });
});
