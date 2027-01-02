import { screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { Bed } from '../../../src/types/Bed/Bed';
import {
  LOG_BED_ID,
  LOG_CROP_ID,
  LOG_DELETED_BED_ID,
  LOG_OTHER_BED_ID
} from '../../fixtures/cultivationLog/buildCultivationLogEntry';
import {
  buildLogBed,
  buildOtherLogBed
} from '../../fixtures/cultivationLog/buildLogGarden';
import {
  agendaPanel,
  journalMocks,
  logPanel,
  renderJournalPage,
  setUpJournalPage,
  tearDownJournalPage
} from './journalPageHarness';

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

beforeEach(setUpJournalPage);
afterEach(tearDownJournalPage);

const SOUTH_BED = 'Bancal sur · Huerto Norte';

function renderSplit(route = '/journal') {
  return renderJournalPage(route, { layout: 'split' });
}

function bedFilter(): HTMLElement {
  return screen.getByRole('combobox', { name: 'Bancal' });
}

function lastLogRequest() {
  return journalMocks.getCultivationLogPage.mock.lastCall?.[0];
}

function lastAgendaRequest() {
  return journalMocks.getReminderPage.mock.lastCall?.[0];
}

describe('JournalPage bed filter', () => {
  it('filters both panels by the chosen bed from their first page', async () => {
    const { user, probe } = renderSplit();
    await screen.findByText('Aún no has anotado ninguna labor.');

    await user.selectOptions(bedFilter(), SOUTH_BED);

    await waitFor(() =>
      expect(lastLogRequest()).toEqual({
        bedId: LOG_OTHER_BED_ID,
        cursor: undefined
      })
    );
    await waitFor(() =>
      expect(lastAgendaRequest()).toEqual({
        status: 'pending',
        bedId: LOG_OTHER_BED_ID,
        page: 1,
        limit: 50
      })
    );
    expect(probe.search).toBe(`?bed=${LOG_OTHER_BED_ID}`);
    expect(probe.navigationType).toBe('PUSH');
  });

  it('applies the bed to the panel of the other tab', async () => {
    const { user } = renderJournalPage();
    await within(logPanel()).findByText('Aún no has anotado ninguna labor.');

    await user.selectOptions(bedFilter(), SOUTH_BED);
    await user.click(screen.getByRole('tab', { name: 'Agenda' }));

    expect(
      await within(agendaPanel()).findByText(
        'No hay recordatorios en este bancal.'
      )
    ).toBeInTheDocument();
    expect(lastAgendaRequest()).toEqual(
      expect.objectContaining({ bedId: LOG_OTHER_BED_ID })
    );
  });

  it('shows every bed again with «Todos los bancales»', async () => {
    const { user, probe } = renderSplit(`/journal?bed=${LOG_BED_ID}`);
    await within(logPanel()).findByText('Ninguna labor en este bancal.');

    await user.selectOptions(bedFilter(), 'Todos los bancales');

    await waitFor(() => expect(probe.search).toBe(''));
    await waitFor(() =>
      expect(lastLogRequest()).toEqual({ cursor: undefined })
    );
    expect(lastAgendaRequest()).toEqual({
      status: 'pending',
      page: 1,
      limit: 50
    });
  });

  it('drops a crop of another bed in the same change', async () => {
    const { user, probe } = renderSplit(`/journal?logCrop=${LOG_CROP_ID}`);
    await within(logPanel()).findByText('Ninguna labor cumple estos filtros.');

    await user.selectOptions(bedFilter(), SOUTH_BED);

    await waitFor(() => expect(probe.search).toBe(`?bed=${LOG_OTHER_BED_ID}`));
    expect(probe.navigationType).toBe('PUSH');
    await waitFor(() =>
      expect(lastLogRequest()).toEqual({
        bedId: LOG_OTHER_BED_ID,
        cursor: undefined
      })
    );
    expect(journalMocks.getCultivationLogPage).not.toHaveBeenCalledWith(
      expect.objectContaining({
        bedId: LOG_OTHER_BED_ID,
        plantInstanceId: LOG_CROP_ID
      })
    );
  });

  it('keeps a crop of the chosen bed', async () => {
    const { user, probe } = renderSplit(`/journal?logCrop=${LOG_CROP_ID}`);
    await within(logPanel()).findByText('Ninguna labor cumple estos filtros.');

    await user.selectOptions(bedFilter(), 'Bancal norte · Huerto Norte');

    await waitFor(() =>
      expect(probe.search).toBe(`?bed=${LOG_BED_ID}&logCrop=${LOG_CROP_ID}`)
    );
  });

  it('has no bed filter inside the panels', async () => {
    renderSplit();
    await screen.findByText('Aún no has anotado ninguna labor.');

    for (const panel of [logPanel(), agendaPanel()]) {
      expect(
        within(panel).queryByRole('combobox', { name: 'Bancal' })
      ).not.toBeInTheDocument();
    }
    expect(screen.getAllByRole('combobox', { name: 'Bancal' })).toHaveLength(1);
  });

  it('keeps a deleted bed in the address and asks both lists for it', async () => {
    const { probe } = renderSplit(`/journal?bed=${LOG_DELETED_BED_ID}`);

    await within(logPanel()).findByText('Ninguna labor en este bancal.');
    expect(bedFilter()).toHaveDisplayValue('Bancal no disponible');
    expect(lastLogRequest()).toEqual({
      bedId: LOG_DELETED_BED_ID,
      cursor: undefined
    });
    await waitFor(() =>
      expect(lastAgendaRequest()).toEqual(
        expect.objectContaining({ bedId: LOG_DELETED_BED_ID })
      )
    );
    expect(probe.search).toBe(`?bed=${LOG_DELETED_BED_ID}`);
    expect(probe.navigationType).toBe('POP');
  });

  it('drops a malformed bed and asks without a bed', async () => {
    const { probe } = renderSplit('/journal?bed=no-es-uuid');

    await waitFor(() => expect(probe.search).toBe(''));
    expect(probe.navigationType).toBe('REPLACE');
    await screen.findByText('Aún no has anotado ninguna labor.');
    expect(lastLogRequest()).toEqual({ cursor: undefined });
    expect(lastAgendaRequest()).toEqual({
      status: 'pending',
      page: 1,
      limit: 50
    });
  });

  it('waits for the beds before asking for the lists of a bed', async () => {
    let serveBeds: ((beds: Bed[]) => void) | undefined;
    journalMocks.getBedList.mockReturnValue(
      new Promise<Bed[]>((resolve) => {
        serveBeds = resolve;
      })
    );

    renderSplit(`/journal?bed=${LOG_BED_ID}`);

    expect(bedFilter()).toBeDisabled();
    expect(bedFilter()).toHaveDisplayValue('Cargando bancales…');
    expect(journalMocks.getCultivationLogPage).not.toHaveBeenCalled();
    expect(journalMocks.getReminderPage).not.toHaveBeenCalled();

    serveBeds?.([buildLogBed(), buildOtherLogBed()]);

    await waitFor(() =>
      expect(lastLogRequest()).toEqual({ bedId: LOG_BED_ID, cursor: undefined })
    );
    await waitFor(() =>
      expect(lastAgendaRequest()).toEqual(
        expect.objectContaining({ bedId: LOG_BED_ID })
      )
    );
  });
});
