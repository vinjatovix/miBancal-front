import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '../../../src/shared/errors/ApiError';
import type { Bed } from '../../../src/types/Bed/Bed';
import { LOCATION_PERMISSIONS } from '../../../src/types/Location/Location';
import { buildBed } from '../../fixtures/beds/buildBed';
import { buildLocation } from '../../fixtures/locations/buildLocation';
import { buildReminder } from '../../fixtures/reminders/buildReminder';
import { buildReminderPage } from '../../fixtures/reminders/buildReminderPage';
import { createDeferred } from '../../test-utils/createDeferred';
import {
  journalMocks,
  renderJournalPage,
  setUpJournalPage,
  tearDownJournalPage
} from '../journal/journalPageHarness';

vi.mock('../../../src/services/anomalies.service', () => ({
  getAnomalyCatalogSummaries: vi.fn(),
  getAnomalySummariesBySlugs: vi.fn()
}));
vi.mock('../../../src/services/beds.service', () => ({ getBedList: vi.fn() }));
vi.mock('../../../src/services/locations.service', () => ({
  getAllLocations: vi.fn()
}));
vi.mock('../../../src/services/cropHistory.service', () => ({
  getCropHistory: vi.fn()
}));
vi.mock('../../../src/services/cultivationLog.service', () => ({
  deleteCultivationLogEntry: vi.fn(),
  getLogDeletionPreview: vi.fn(),
  getCultivationLogEntry: vi.fn(),
  getCultivationLogPage: vi.fn(),
  recordCultivationLogEntry: vi.fn()
}));
vi.mock('../../../src/services/gardenInputs.service', () => ({
  getGardenInputCatalog: vi.fn()
}));
vi.mock('../../../src/services/plants.service', () => ({
  getPlantsByIds: vi.fn(),
  getPlantSummariesByIds: vi.fn(),
  searchPlants: vi.fn()
}));
vi.mock('../../../src/services/reminders.service', () => ({
  createReminder: vi.fn(),
  deleteReminder: vi.fn(),
  getReminder: vi.fn(),
  getReminderPage: vi.fn(),
  updateReminder: vi.fn()
}));

const SHARED_LOC = buildLocation({
  id: 'loc-shared',
  name: 'Huerto de Lucía',
  ownerUsername: 'Lucía',
  permission: LOCATION_PERMISSIONS.editor
});
const SHARED_BED = buildBed({
  id: 'b-shared',
  locationId: SHARED_LOC.id,
  name: 'Bancal Compartido',
  location: { id: SHARED_LOC.id, name: SHARED_LOC.name }
});

beforeEach(() => {
  setUpJournalPage();
});

afterEach(() => {
  tearDownJournalPage();
});

describe('RemindersPage (shared garden integration)', () => {
  it('shows shared error notice and retries when clicking Reintentar', async () => {
    const user = userEvent.setup();
    journalMocks.getAllLocations.mockResolvedValue([SHARED_LOC]);
    const sharedError = new ApiError('Error', 500);

    journalMocks.getBedList.mockImplementation((req) => {
      if (req?.locationId === SHARED_LOC.id) return Promise.reject(sharedError);
      return Promise.resolve([]);
    });

    renderJournalPage('/journal?tab=agenda');

    const agenda = within(await screen.findByRole('tabpanel'));
    expect(
      await agenda.findByText('No hemos podido cargar los huertos compartidos.')
    ).toBeVisible();

    const retryBtn = agenda.getByRole('button', { name: 'Reintentar' });
    journalMocks.getBedList.mockResolvedValueOnce([SHARED_BED]);

    await user.click(retryBtn);

    await waitFor(() =>
      expect(
        agenda.queryByText('No hemos podido cargar los huertos compartidos.')
      ).not.toBeInTheDocument()
    );
  });

  it('does not report noBeds when user has only shared beds and offers Crear recordatorio', async () => {
    journalMocks.getAllLocations.mockResolvedValue([SHARED_LOC]);
    journalMocks.getBedList.mockImplementation((req) => {
      if (req?.locationId === SHARED_LOC.id)
        return Promise.resolve([SHARED_BED]);
      return Promise.resolve([]);
    });

    renderJournalPage('/journal?tab=agenda');

    expect(
      await screen.findByRole('button', { name: 'Nuevo recordatorio' })
    ).toBeVisible();
    expect(
      screen.queryByText('No tienes ningún bancal')
    ).not.toBeInTheDocument();
  });

  it('does not display noBeds notice while shared beds are loading even without owned beds', async () => {
    journalMocks.getAllLocations.mockReturnValue(new Promise(() => {}));
    journalMocks.getBedList.mockResolvedValue([]);

    renderJournalPage('/journal?tab=agenda');

    await waitFor(() =>
      expect(screen.queryByRole('progressbar')).not.toBeInTheDocument()
    );
    expect(
      screen.queryByText('No tienes ningún bancal')
    ).not.toBeInTheDocument();
  });

  it('closes dialog and displays custom message on 403 error when deleting', async () => {
    const user = userEvent.setup();
    const reminder = buildReminder({
      id: 'rem-forbidden',
      bedId: SHARED_BED.id,
      locationId: SHARED_LOC.id,
      permission: 'editor',
      metadata: {
        createdAt: new Date(),
        createdBy: 'hortelano',
        updatedAt: new Date(),
        updatedBy: 'hortelano'
      }
    });

    journalMocks.getAllLocations.mockResolvedValue([SHARED_LOC]);
    journalMocks.getBedList.mockImplementation((req) => {
      if (req?.locationId === SHARED_LOC.id)
        return Promise.resolve([SHARED_BED]);
      return Promise.resolve([]);
    });
    journalMocks.getReminderPage.mockResolvedValue(
      buildReminderPage([reminder])
    );
    journalMocks.deleteReminder.mockRejectedValue(
      new ApiError('Forbidden', 403)
    );

    renderJournalPage('/journal?tab=agenda');

    const card = await screen.findByRole('article');
    const deleteBtn = within(card).getByRole('button', { name: /Borrar/ });
    await user.click(deleteBtn);

    const dialog = await screen.findByRole('alertdialog');
    const confirmBtn = within(dialog).getByRole('button', { name: 'Borrar' });
    await user.click(confirmBtn);

    expect(
      await screen.findByText(
        'No puedes borrar este recordatorio: lo creó otra persona o alguna de sus plantas está en un huerto que no se comparte contigo.'
      )
    ).toBeVisible();
    await waitFor(() =>
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    );
  });

  it('creates a reminder in a shared bed without owned beds', async () => {
    const user = userEvent.setup();
    journalMocks.getAllLocations.mockResolvedValue([SHARED_LOC]);
    journalMocks.getBedList.mockImplementation((req) => {
      if (req?.locationId === SHARED_LOC.id)
        return Promise.resolve([SHARED_BED]);
      return Promise.resolve([]);
    });
    journalMocks.createReminder.mockResolvedValue(
      buildReminder({ id: 'rem-new' })
    );

    renderJournalPage('/journal?tab=agenda');

    const openBtn = await screen.findByRole('button', {
      name: 'Nuevo recordatorio'
    });
    await user.click(openBtn);

    const dialog = await screen.findByRole('dialog');
    const bedSelect = within(dialog).getByRole('combobox', { name: 'Bancal' });
    await user.selectOptions(
      bedSelect,
      'Bancal Compartido · Huerto de Lucía (Lucía)'
    );
    await user.selectOptions(
      within(dialog).getByRole('combobox', { name: 'Tipo de tarea' }),
      'watering'
    );

    const saveBtn = within(dialog).getByRole('button', { name: 'Guardar' });
    await user.click(saveBtn);

    expect(await screen.findByText('Recordatorio creado.')).toBeVisible();
  });

  it('shows custom 404 message when creating a reminder in a missing place', async () => {
    const user = userEvent.setup();
    journalMocks.getAllLocations.mockResolvedValue([SHARED_LOC]);
    journalMocks.getBedList.mockImplementation((req) => {
      if (req?.locationId === SHARED_LOC.id)
        return Promise.resolve([SHARED_BED]);
      return Promise.resolve([]);
    });
    journalMocks.createReminder.mockRejectedValue(
      new ApiError('Place gone', 404)
    );

    renderJournalPage('/journal?tab=agenda');

    const openBtn = await screen.findByRole('button', {
      name: 'Nuevo recordatorio'
    });
    await user.click(openBtn);

    const dialog = await screen.findByRole('dialog');
    const bedSelect = within(dialog).getByRole('combobox', { name: 'Bancal' });
    await user.selectOptions(
      bedSelect,
      'Bancal Compartido · Huerto de Lucía (Lucía)'
    );
    await user.selectOptions(
      within(dialog).getByRole('combobox', { name: 'Tipo de tarea' }),
      'watering'
    );

    journalMocks.getAllLocations.mockClear();
    journalMocks.getBedList.mockClear();
    const saveBtn = within(dialog).getByRole('button', { name: 'Guardar' });
    await user.click(saveBtn);

    expect(
      await screen.findByText(
        'El bancal o alguna de las plantas elegidas ya no están disponibles. Hemos actualizado la lista.'
      )
    ).toBeVisible();
    await waitFor(() =>
      expect(journalMocks.getAllLocations).toHaveBeenCalledTimes(1)
    );
    expect(journalMocks.getBedList).toHaveBeenCalledWith(
      expect.objectContaining({ locationId: SHARED_LOC.id })
    );
  });

  it('says that the names are loading until the shared beds arrive', async () => {
    const reading = createDeferred<Bed[]>();
    journalMocks.getAllLocations.mockResolvedValue([SHARED_LOC]);
    journalMocks.getBedList.mockImplementation((req) =>
      req?.locationId === SHARED_LOC.id ? reading.promise : Promise.resolve([])
    );
    journalMocks.getReminderPage.mockResolvedValue(
      buildReminderPage([
        buildReminder({
          bedId: SHARED_BED.id,
          locationId: SHARED_LOC.id,
          permission: LOCATION_PERMISSIONS.editor
        })
      ])
    );

    renderJournalPage('/journal?tab=agenda');

    const card = await screen.findByRole('article');
    expect(await within(card).findByText('Cargando…')).toBeVisible();
    await waitFor(() =>
      expect(journalMocks.getBedList).toHaveBeenCalledTimes(2)
    );
    reading.resolve([SHARED_BED]);
    expect(
      await within(card).findByText('Bancal Compartido · Huerto de Lucía')
    ).toBeVisible();
  });
});
