import { screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import '../../src/i18n/messages/cultivationLog';
import '../../src/i18n/messages/plantRelations';
import { buildEntryOfEachType } from '../fixtures/cultivationLog/buildCultivationLogEntry';
import { buildCultivationLogPage } from '../fixtures/cultivationLog/buildCultivationLogPage';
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
  deleteCultivationLogEntry: vi.fn()
}));
vi.mock('../../src/services/reminders.service', () => ({
  getReminderPage: vi.fn(),
  getReminder: vi.fn(),
  createReminder: vi.fn(),
  updateReminder: vi.fn(),
  deleteReminder: vi.fn()
}));
vi.mock('../../src/services/beds.service', () => ({ getBedList: vi.fn() }));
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
