import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { t } from '../../../src/i18n/core/t';
import type { CultivationLogEntry } from '../../../src/types/CultivationLog/CultivationLogEntry';
import {
  buildHarvestEntry,
  buildWateringEntry,
  logEntryId
} from '../../fixtures/cultivationLog/buildCultivationLogEntry';
import { buildCultivationLogPage } from '../../fixtures/cultivationLog/buildCultivationLogPage';
import { LOG_PLANTS } from '../../fixtures/cultivationLog/buildLogGarden';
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

function wateringsOfDays(days: readonly string[]): CultivationLogEntry[] {
  return days.map((date, index) =>
    buildWateringEntry({ id: logEntryId(index + 1), date })
  );
}

function setVisibility(state: DocumentVisibilityState): void {
  Object.defineProperty(document, 'visibilityState', {
    configurable: true,
    get: () => state
  });
}

beforeEach(() => {
  setUpCultivationLogPage();
  setVisibility('visible');
});

afterEach(() => {
  tearDownCultivationLogPage();
});

describe('CultivationLogPage', () => {
  it('shows the title and the intro while the entries load', () => {
    logPageMocks.getCultivationLogPage.mockReturnValue(new Promise(() => {}));

    renderCultivationLogPage();

    expect(
      screen.getByRole('heading', { level: 2, name: 'Cuaderno de cultivo' })
    ).toBeInTheDocument();
    expect(
      screen.getByText(t('cultivationLog.page.intro'))
    ).toBeInTheDocument();
    expect(screen.getByRole('status')).toBeInTheDocument();
  });

  it('offers to retry a failed list', async () => {
    logPageMocks.getCultivationLogPage.mockRejectedValueOnce(new Error('boom'));
    const { user } = renderCultivationLogPage();

    await user.click(
      await screen.findByRole('button', { name: /reintentar/i })
    );

    expect(
      await screen.findByText('Aún no has anotado ninguna labor.')
    ).toBeInTheDocument();
  });

  it('tells when there are no beds yet', async () => {
    logPageMocks.getBedList.mockResolvedValue([]);

    renderCultivationLogPage();

    expect(
      await screen.findByRole('link', { name: 'Ir a mis ubicaciones' })
    ).toHaveAttribute('href', '/locations');
    expect(
      screen.queryByText('Aún no has anotado ninguna labor.')
    ).not.toBeInTheDocument();
  });

  it('puts the notice about beds above old entries', async () => {
    logPageMocks.getBedList.mockResolvedValue([]);
    logPageMocks.getCultivationLogPage.mockResolvedValue(
      buildCultivationLogPage(wateringsOfDays(['2026-12-09']))
    );

    renderCultivationLogPage();

    const notice = await screen.findByText(
      'Para anotar labores necesitas un bancal.'
    );
    const list = screen.getByRole('list', { name: 'Hoy' });
    expect(
      notice.compareDocumentPosition(list) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
  });

  it.each([
    ['loading', () => new Promise<never>(() => {})],
    ['failing', () => Promise.reject(new Error('boom'))]
  ])(
    'does not claim a lack of beds while they are %s',
    async (_label, read) => {
      logPageMocks.getBedList.mockImplementation(read);

      renderCultivationLogPage();

      expect(
        await screen.findByText('Aún no has anotado ninguna labor.')
      ).toBeInTheDocument();
      expect(
        screen.queryByText('Para anotar labores necesitas un bancal.')
      ).not.toBeInTheDocument();
    }
  );

  it('groups the days from newest to oldest without totals', async () => {
    logPageMocks.getCultivationLogPage.mockResolvedValue(
      buildCultivationLogPage([
        ...wateringsOfDays(['2026-12-09', '2026-12-08']),
        buildHarvestEntry({ id: logEntryId(3), date: '2026-07-10' })
      ])
    );

    renderCultivationLogPage();

    await screen.findByRole('list', { name: 'Hoy' });
    expect(
      screen
        .getAllByRole('heading', { level: 3 })
        .map((heading) => heading.textContent)
    ).toEqual(['Hoy', 'Ayer', 'viernes, 10 de julio']);
    expect(screen.queryByText(/total/i)).not.toBeInTheDocument();
  });

  it('loads more entries, moves the focus and announces them', async () => {
    logPageMocks.getCultivationLogPage
      .mockResolvedValueOnce(
        buildCultivationLogPage(wateringsOfDays(['2026-12-09']), 'cursor-2')
      )
      .mockResolvedValueOnce(
        buildCultivationLogPage([
          buildHarvestEntry({ id: logEntryId(2), date: '2026-12-08' })
        ])
      );
    const { user } = renderCultivationLogPage();

    await user.click(await screen.findByRole('button', { name: 'Cargar más' }));

    const added = await screen.findByRole('article', {
      name: 'Cosecha, Tomate Cherry, Bancal norte'
    });
    await waitFor(() => expect(added).toHaveFocus());
    expect(screen.getByText('1 labor más')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Cargar más' })
    ).not.toBeInTheDocument();
  });

  it('keeps the loaded entries when the next page fails', async () => {
    logPageMocks.getCultivationLogPage
      .mockResolvedValueOnce(
        buildCultivationLogPage(wateringsOfDays(['2026-12-09']), 'cursor-2')
      )
      .mockRejectedValueOnce(new Error('boom'));
    const { user } = renderCultivationLogPage();

    await user.click(await screen.findByRole('button', { name: 'Cargar más' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No hemos podido cargar más labores.'
    );
    expect(screen.getAllByRole('article')).toHaveLength(1);
  });

  it('keeps the list when the names fail and retries them', async () => {
    logPageMocks.getPlantSummariesByIds.mockRejectedValue(new Error('boom'));
    logPageMocks.getCultivationLogPage.mockResolvedValue(
      buildCultivationLogPage([buildHarvestEntry()])
    );

    const { user } = renderCultivationLogPage();

    expect(
      await screen.findByText('No hemos podido cargar todos los nombres.')
    ).toBeInTheDocument();
    const entry = screen.getByRole('article', {
      name: 'Cosecha, planta no disponible Cherry, Bancal norte'
    });
    expect(within(entry).getByText('800 g')).toBeInTheDocument();

    logPageMocks.getPlantSummariesByIds.mockResolvedValue(LOG_PLANTS);
    await user.click(screen.getByRole('button', { name: 'Reintentar' }));

    expect(
      await screen.findByRole('article', {
        name: 'Cosecha, Tomate Cherry, Bancal norte'
      })
    ).toBeInTheDocument();
    expect(
      screen.queryByText('No hemos podido cargar todos los nombres.')
    ).not.toBeInTheDocument();
  });

  it('moves today forward at midnight', async () => {
    logPageMocks.getCultivationLogPage.mockResolvedValue(
      buildCultivationLogPage(wateringsOfDays(['2026-12-09']))
    );
    renderCultivationLogPage();
    await screen.findByRole('list', { name: 'Hoy' });

    vi.setSystemTime(new Date(2026, 11, 10, 0, 0, 5));
    fireEvent(document, new Event('visibilitychange'));

    expect(
      await screen.findByRole('list', { name: 'Ayer' })
    ).toBeInTheDocument();
  });

  it('reads the beds with their crops once', async () => {
    renderCultivationLogPage();

    await screen.findByText('Aún no has anotado ninguna labor.');
    expect(logPageMocks.getBedList).toHaveBeenCalledTimes(1);
    expect(logPageMocks.getBedList).toHaveBeenCalledWith({
      include: 'location,plantInstances'
    });
  });
});
