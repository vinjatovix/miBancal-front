import { screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { LOCATION_PERMISSIONS } from '../../../src/types/Location/Location';
import { buildLocation } from '../../fixtures/locations/buildLocation';
import {
  journalMocks,
  renderJournalPage,
  setUpJournalPage,
  tearDownJournalPage
} from './journalPageHarness';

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

const OWN_LOC = buildLocation({
  id: 'loc-own',
  name: 'Mi Huerto',
  permission: LOCATION_PERMISSIONS.owner
});

beforeEach(() => {
  setUpJournalPage();
});

afterEach(() => {
  tearDownJournalPage();
});

describe('JournalPage (without shared locations)', () => {
  it('requests /locations once and makes no shared bed requests', async () => {
    journalMocks.getAllLocations.mockResolvedValue([OWN_LOC]);

    renderJournalPage();

    await waitFor(() =>
      expect(
        screen.getByRole('heading', { level: 1, name: 'Diario' })
      ).toBeVisible()
    );

    expect(journalMocks.getAllLocations).toHaveBeenCalledTimes(1);
    expect(journalMocks.getBedList).toHaveBeenCalledWith({
      include: 'location,plantInstances'
    });
    expect(journalMocks.getBedList).not.toHaveBeenCalledWith(
      expect.objectContaining({ locationId: expect.any(String) })
    );
  });
});
