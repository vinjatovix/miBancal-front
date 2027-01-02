import { screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  buildHarvestEntry,
  LOG_DELETED_BED_ID,
  LOG_RETIRED_CROP_ID,
  LOG_TOMATO_ID
} from '../../fixtures/cultivationLog/buildCultivationLogEntry';
import { buildCultivationLogPage } from '../../fixtures/cultivationLog/buildCultivationLogPage';
import { RECORDED_NAMES } from '../../fixtures/cultivationLog/recordedNames';
import { buildCropHistoryEntry } from '../../fixtures/plantInstances/buildCropHistoryEntry';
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

beforeEach(() => {
  setUpCultivationLogPage();
  serveHarvest();
});

afterEach(() => {
  tearDownCultivationLogPage();
});

const NAMES_NOTICE = 'No hemos podido cargar todos los nombres.';

function serveHarvest(bed: { readonly bedId?: string } = {}): void {
  logPageMocks.getCultivationLogPage.mockResolvedValue(
    buildCultivationLogPage([
      buildHarvestEntry({
        ...RECORDED_NAMES,
        plantInstanceId: LOG_RETIRED_CROP_ID,
        ...bed
      })
    ])
  );
}

describe('CultivationLogPage with recorded names', () => {
  it('shows the recorded species until the history answers', async () => {
    logPageMocks.getCropHistory.mockRejectedValue(new Error('boom'));
    const { user } = renderCultivationLogPage();

    const entry = await screen.findByRole('article', {
      name: 'Cosecha, Tomate, Bancal norte'
    });
    expect(within(entry).queryByText('retirado')).not.toBeInTheDocument();
    expect(screen.getByText(NAMES_NOTICE)).toBeInTheDocument();

    logPageMocks.getCropHistory.mockResolvedValue([
      buildCropHistoryEntry({ plantId: LOG_TOMATO_ID })
    ]);
    await user.click(screen.getByRole('button', { name: 'Reintentar' }));

    expect(
      await screen.findByText('Tomate · sembrado el 3 de abril')
    ).toBeInTheDocument();
    expect(screen.getByText('retirado')).toBeInTheDocument();
    expect(screen.queryByText(NAMES_NOTICE)).not.toBeInTheDocument();
  });

  it('shows the recorded names without marks when the beds fail', async () => {
    serveHarvest({ bedId: LOG_DELETED_BED_ID });
    logPageMocks.getBedList.mockRejectedValue(new Error('boom'));

    renderCultivationLogPage();

    const entry = await screen.findByRole('article', {
      name: 'Cosecha, Tomate, Bancal norte · Huerto de casa'
    });
    expect(within(entry).queryByText('borrado')).not.toBeInTheDocument();
    expect(screen.getByText(NAMES_NOTICE)).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Reintentar' })
    ).toBeInTheDocument();
  });

  it('cannot name the crop when the species fail', async () => {
    logPageMocks.getPlantSummariesByIds.mockRejectedValue(new Error('boom'));

    renderCultivationLogPage();

    expect(
      await screen.findByRole('article', {
        name: 'Cosecha, cultivo no disponible, Bancal norte'
      })
    ).toBeInTheDocument();
    expect(screen.getByText(NAMES_NOTICE)).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Reintentar' })
    ).toBeInTheDocument();
  });

  it('names the recorded species in the deletion', async () => {
    const { user } = renderCultivationLogPage();

    await user.click(
      await screen.findByRole('button', {
        name: 'Borrar cosecha de Tomate del 9 de diciembre en Bancal norte'
      })
    );

    expect(screen.getByRole('alertdialog')).toHaveTextContent(
      'Vas a borrar: cosecha de Tomate del 9 de diciembre en Bancal norte.'
    );
  });
});
