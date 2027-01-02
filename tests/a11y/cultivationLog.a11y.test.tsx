import { screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import '../../src/i18n/messages/cultivationLog';
import '../../src/i18n/messages/plantRelations';
import {
  buildEntryOfEachType,
  buildTransplantEntry,
  buildWateringEntry,
  LOG_DELETED_BED_ID,
  LOG_OTHER_BED_ID,
  logEntryId
} from '../fixtures/cultivationLog/buildCultivationLogEntry';
import { buildCultivationLogPage } from '../fixtures/cultivationLog/buildCultivationLogPage';
import {
  RECORDED_BED,
  RECORDED_NAMES
} from '../fixtures/cultivationLog/recordedNames';
import {
  logPageMocks,
  renderCultivationLogPage,
  setUpCultivationLogPage,
  tearDownCultivationLogPage
} from '../pages/cultivationLog/cultivationLogPageHarness';
import { expectNoAxeViolations } from '../test-utils/axe';

vi.mock('../../src/services/cultivationLog.service', () => ({
  getCultivationLogPage: vi.fn(),
  getCultivationLogEntry: vi.fn(),
  recordCultivationLogEntry: vi.fn(),
  deleteCultivationLogEntry: vi.fn(),
  getLogDeletionPreview: vi.fn()
}));
vi.mock('../../src/services/reminders.service', () => ({
  getReminderPage: vi.fn(),
  getReminder: vi.fn(),
  createReminder: vi.fn(),
  updateReminder: vi.fn(),
  deleteReminder: vi.fn()
}));
vi.mock('../../src/services/beds.service', () => ({ getBedList: vi.fn() }));
vi.mock('../../src/services/locations.service', () => ({
  getAllLocations: vi.fn()
}));
vi.mock('../../src/services/cropHistory.service', () => ({
  getCropHistory: vi.fn()
}));
vi.mock('../../src/services/plants.service', () => ({
  getPlantSummariesByIds: vi.fn(),
  getPlantsByIds: vi.fn(),
  searchPlants: vi.fn()
}));
vi.mock('../../src/services/gardenInputs.service', () => ({
  getGardenInputCatalog: vi.fn()
}));
vi.mock('../../src/services/anomalies.service', () => ({
  getAnomalyCatalogSummaries: vi.fn(),
  getAnomalySummariesBySlugs: vi.fn()
}));

const ENTRIES = buildEntryOfEachType();

const ENTRIES_OF_CHANGED_BEDS = [
  buildWateringEntry({
    id: logEntryId(1),
    bedId: LOG_DELETED_BED_ID,
    ...RECORDED_BED
  }),
  buildWateringEntry({ id: logEntryId(2), bedName: 'Bancal viejo' }),
  buildTransplantEntry({
    ...RECORDED_NAMES,
    id: logEntryId(3),
    bedName: 'Bancal sur',
    details: { fromBedId: LOG_DELETED_BED_ID, toBedId: LOG_OTHER_BED_ID }
  })
];

beforeEach(() => {
  setUpCultivationLogPage();
  logPageMocks.getCultivationLogPage.mockResolvedValue(
    buildCultivationLogPage(ENTRIES)
  );
});

afterEach(tearDownCultivationLogPage);

describe('Cultivation log accessibility (a11y)', () => {
  it.each(['light', 'dark'] as const)(
    'has zero axe violations on a log with entries in %s theme',
    async (theme) => {
      const { container } = renderCultivationLogPage();

      await waitFor(() =>
        expect(screen.getAllByRole('article')).toHaveLength(ENTRIES.length)
      );

      await expect(
        expectNoAxeViolations(container, { theme })
      ).resolves.toBeUndefined();
    }
  );

  it.each(['light', 'dark'] as const)(
    'has zero axe violations on deleted and renamed beds in %s theme',
    async (theme) => {
      logPageMocks.getCultivationLogPage.mockResolvedValue(
        buildCultivationLogPage(ENTRIES_OF_CHANGED_BEDS)
      );
      const { container } = renderCultivationLogPage();

      expect(await screen.findAllByText('borrado')).toHaveLength(2);
      expect(
        screen.getByText('Bancal viejo (ahora «Bancal norte»)')
      ).toBeInTheDocument();

      await expect(
        expectNoAxeViolations(container, { theme })
      ).resolves.toBeUndefined();
    }
  );

  it('has zero axe violations on the treatment form', async () => {
    const { user } = renderCultivationLogPage();
    await user.click(
      await screen.findByRole('button', { name: 'Anotar labor' })
    );
    const dialog = await screen.findByRole('dialog', { name: 'Anotar labor' });
    await user.selectOptions(
      within(dialog).getByRole('combobox', { name: 'Labor' }),
      'Tratamiento'
    );

    expect(
      within(dialog).getByRole('combobox', { name: 'Objetivo' })
    ).toBeInTheDocument();
    expect(
      await within(dialog).findByRole('option', { name: 'Purín de ortiga' })
    ).toBeInTheDocument();

    await expect(expectNoAxeViolations(document.body)).resolves.toBeUndefined();
  });

  it('has zero axe violations on the delete confirmation', async () => {
    const { user } = renderCultivationLogPage();
    const [deleteButton] = await screen.findAllByRole('button', {
      name: /^Borrar /
    });

    await user.click(deleteButton);

    expect(
      screen.getByRole('alertdialog', { name: '¿Borrar esta labor?' })
    ).toBeInTheDocument();
    await expect(expectNoAxeViolations(document.body)).resolves.toBeUndefined();
  });
});
