import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '../../../src/shared/errors/ApiError';
import { LOCATION_PERMISSIONS } from '../../../src/types/Location/Location';
import { buildBed } from '../../fixtures/beds/buildBed';
import { buildLocation } from '../../fixtures/locations/buildLocation';
import { buildWateringEntry } from '../../fixtures/cultivationLog/buildCultivationLogEntry';
import { buildCultivationLogPage } from '../../fixtures/cultivationLog/buildCultivationLogPage';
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
  getLogDeletionPreview: vi.fn(),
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
        'No hemos podido cargar los huertos compartidos.'
      )
    ).toBeVisible();

    const retryBtn = within(panel).getByRole('button', { name: 'Reintentar' });
    logPageMocks.getBedList.mockResolvedValueOnce([SHARED_BED]);

    await user.click(retryBtn);

    await waitFor(() =>
      expect(
        within(panel).queryByText(
          'No hemos podido cargar los huertos compartidos.'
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

  it('closes dialog and displays custom message on 403 error when deleting', async () => {
    const user = userEvent.setup();
    const entry = buildWateringEntry({
      id: 'entry-forbidden',
      permission: 'editor',
      recordedBy: 'hortelano'
    });
    logPageMocks.getAllLocations.mockResolvedValue([SHARED_LOC]);
    logPageMocks.getBedList.mockImplementation((req) => {
      if (req?.locationId === SHARED_LOC.id)
        return Promise.resolve([SHARED_BED]);
      return Promise.resolve([]);
    });
    logPageMocks.getCultivationLogPage.mockResolvedValue(
      buildCultivationLogPage([entry])
    );
    logPageMocks.deleteCultivationLogEntry.mockRejectedValue(
      new ApiError('Forbidden', 403)
    );

    renderCultivationLogPage();

    const deleteBtn = await screen.findByRole('button', { name: /Borrar/ });
    await user.click(deleteBtn);

    const dialog = await screen.findByRole('alertdialog');
    const confirmBtn = within(dialog).getByRole('button', { name: 'Borrar' });
    await user.click(confirmBtn);

    expect(
      await screen.findByText(
        'Solo puede borrar esta labor quien la anotó o la persona dueña del huerto.'
      )
    ).toBeVisible();
    await waitFor(() =>
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    );
  });

  it('records an entry in a shared bed without owned beds', async () => {
    const user = userEvent.setup();
    logPageMocks.getAllLocations.mockResolvedValue([SHARED_LOC]);
    logPageMocks.getBedList.mockImplementation((req) => {
      if (req?.locationId === SHARED_LOC.id)
        return Promise.resolve([SHARED_BED]);
      return Promise.resolve([]);
    });

    renderCultivationLogPage();

    const openBtn = await screen.findByRole('button', {
      name: 'Anotar labor'
    });
    await user.click(openBtn);

    const dialog = await screen.findByRole('dialog');
    const bedSelect = within(dialog).getByRole('combobox', { name: 'Bancal' });
    await user.selectOptions(
      bedSelect,
      'Bancal Compartido · Huerto Ajeno (Lucía)'
    );
    await user.selectOptions(
      within(dialog).getByRole('combobox', { name: 'Labor' }),
      'Riego'
    );

    const saveBtn = within(dialog).getByRole('button', {
      name: 'Guardar'
    });
    await user.click(saveBtn);

    expect(await screen.findByText('Labor anotada.')).toBeVisible();
  });

  it('shows custom 404 message when recording fails because bed is gone', async () => {
    const user = userEvent.setup();
    logPageMocks.getAllLocations.mockResolvedValue([SHARED_LOC]);
    logPageMocks.getBedList.mockImplementation((req) => {
      if (req?.locationId === SHARED_LOC.id)
        return Promise.resolve([SHARED_BED]);
      return Promise.resolve([]);
    });
    logPageMocks.recordCultivationLogEntry.mockRejectedValue(
      new ApiError('Bed gone', 404)
    );

    renderCultivationLogPage();

    const openBtn = await screen.findByRole('button', {
      name: 'Anotar labor'
    });
    await user.click(openBtn);

    const dialog = await screen.findByRole('dialog');
    const bedSelect = within(dialog).getByRole('combobox', { name: 'Bancal' });
    await user.selectOptions(
      bedSelect,
      'Bancal Compartido · Huerto Ajeno (Lucía)'
    );
    await user.selectOptions(
      within(dialog).getByRole('combobox', { name: 'Labor' }),
      'Riego'
    );

    const saveBtn = within(dialog).getByRole('button', {
      name: 'Guardar'
    });
    await user.click(saveBtn);

    const matches = await screen.findAllByText(
      'Ese bancal ya no está disponible. Elige otro.'
    );
    expect(matches.length).toBeGreaterThanOrEqual(1);
    expect(matches[0]).toBeVisible();
  });
});
