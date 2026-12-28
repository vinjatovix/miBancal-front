import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '../../../src/shared/errors/ApiError';
import { LOCATION_PERMISSIONS } from '../../../src/types/Location/Location';
import { buildBed } from '../../fixtures/beds/buildBed';
import { buildLocation } from '../../fixtures/locations/buildLocation';
import {
  logPageMocks,
  renderCultivationLogPage,
  setUpCultivationLogPage,
  tearDownCultivationLogPage
} from './cultivationLogPageHarness';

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
  getCultivationLogEntry: vi.fn(),
  getCultivationLogPage: vi.fn(),
  recordCultivationLogEntry: vi.fn()
}));
vi.mock('../../../src/services/gardenInputs.service', () => ({
  getGardenInputCatalog: vi.fn()
}));
vi.mock('../../../src/services/plants.service', () => ({
  getPlantSummariesByIds: vi.fn(),
  getPlantsByIds: vi.fn(),
  searchPlants: vi.fn()
}));
vi.mock('../../../src/services/reminders.service', () => ({
  getReminderPage: vi.fn(),
  getReminder: vi.fn(),
  createReminder: vi.fn(),
  updateReminder: vi.fn(),
  deleteReminder: vi.fn()
}));

const SHARED_LOC = buildLocation({
  id: 'loc-shared',
  name: 'Huerto Ajeno',
  permission: LOCATION_PERMISSIONS.editor
});
const SHARED_BED = buildBed({
  id: 'b-shared',
  locationId: SHARED_LOC.id,
  name: 'Bancal Compartido'
});

beforeEach(() => {
  setUpCultivationLogPage();
});

afterEach(() => {
  tearDownCultivationLogPage();
});

describe('CultivationLogPage (shared garden integration)', () => {
  it('shows shared error notice and retries when clicking Reintentar', async () => {
    const user = userEvent.setup();
    logPageMocks.getAllLocations.mockResolvedValue([SHARED_LOC]);
    const sharedError = new ApiError('Error', 500);

    logPageMocks.getBedList.mockImplementation((req) => {
      if (req?.locationId === SHARED_LOC.id) return Promise.reject(sharedError);
      return Promise.resolve([]);
    });

    renderCultivationLogPage();

    const panel = await screen.findByRole('tabpanel', { name: 'Cuaderno' });
    expect(
      await within(panel).findByText(
        'No hemos podido cargar los bancales compartidos.'
      )
    ).toBeVisible();

    const retryBtn = within(panel).getByRole('button', { name: 'Reintentar' });
    logPageMocks.getBedList.mockResolvedValueOnce([SHARED_BED]);

    await user.click(retryBtn);

    await waitFor(() =>
      expect(
        within(panel).queryByText(
          'No hemos podido cargar los bancales compartidos.'
        )
      ).not.toBeInTheDocument()
    );
  });

  it('does not report noBeds when user has only shared beds and offers Anotar labor', async () => {
    logPageMocks.getAllLocations.mockResolvedValue([SHARED_LOC]);
    logPageMocks.getBedList.mockImplementation((req) => {
      if (req?.locationId === SHARED_LOC.id)
        return Promise.resolve([SHARED_BED]);
      return Promise.resolve([]);
    });

    renderCultivationLogPage();

    expect(
      await screen.findByRole('button', { name: 'Anotar labor' })
    ).toBeVisible();
    expect(
      screen.queryByText('No tienes ningún bancal')
    ).not.toBeInTheDocument();
  });

  it('does not display noBeds notice while shared beds are loading even without owned beds', async () => {
    logPageMocks.getAllLocations.mockReturnValue(new Promise(() => {}));
    logPageMocks.getBedList.mockResolvedValue([]);

    renderCultivationLogPage();

    await waitFor(() =>
      expect(screen.queryByRole('progressbar')).not.toBeInTheDocument()
    );
    expect(
      screen.queryByText('No tienes ningún bancal')
    ).not.toBeInTheDocument();
  });
});
