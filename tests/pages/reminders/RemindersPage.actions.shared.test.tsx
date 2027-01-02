import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '../../../src/shared/errors/ApiError';
import { LOCATION_PERMISSIONS } from '../../../src/types/Location/Location';
import { buildBed } from '../../fixtures/beds/buildBed';
import { buildLocation } from '../../fixtures/locations/buildLocation';
import { buildReminder } from '../../fixtures/reminders/buildReminder';
import { buildReminderPage } from '../../fixtures/reminders/buildReminderPage';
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
  permission: LOCATION_PERMISSIONS.editor
});
const SHARED_BED = buildBed({
  id: 'b-shared',
  locationId: SHARED_LOC.id,
  name: 'Bancal Compartido'
});

beforeEach(() => {
  setUpJournalPage();
});

afterEach(() => {
  tearDownJournalPage();
});

describe('RemindersPage actions (shared 403 on delete)', () => {
  it('explains a 403 error when deleting a reminder created by someone else', async () => {
    const user = userEvent.setup();
    const reminder = buildReminder({
      id: 'rem-shared',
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
  });
});
