import { screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { LOCATION_PERMISSIONS } from '../../../src/types/Location/Location';
import {
  LOG_BED_ID,
  LOG_OTHER_BED_ID
} from '../../fixtures/cultivationLog/buildCultivationLogEntry';
import {
  buildLogBed,
  buildLogCropInstance,
  buildOtherLogBed
} from '../../fixtures/cultivationLog/buildLogGarden';
import { buildLocation } from '../../fixtures/locations/buildLocation';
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

const SHARED_LOCATION = buildLocation({
  id: 'loc-shared',
  permission: LOCATION_PERMISSIONS.editor
});
const SHARED_BED = buildOtherLogBed({
  name: 'Bancal prestado',
  permission: LOCATION_PERMISSIONS.editor,
  plantInstances: [
    buildLogCropInstance({
      id: '7a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d',
      bedId: LOG_OTHER_BED_ID,
      variety: 'Rosa'
    })
  ]
});
const EMPTY_GARDENS = 'Ninguna labor en los huertos elegidos.';

beforeEach(() => {
  setUpJournalPage();
  journalMocks.getAllLocations.mockResolvedValue([SHARED_LOCATION]);
  journalMocks.getBedList.mockImplementation((request) =>
    Promise.resolve(
      request?.locationId === SHARED_LOCATION.id
        ? [SHARED_BED]
        : [buildLogBed()]
    )
  );
});
afterEach(tearDownJournalPage);

function renderSplit(search = '') {
  return renderJournalPage(`/journal${search}`, { layout: 'split' });
}

function gardenField(): Promise<HTMLElement> {
  return screen.findByRole('combobox', { name: 'Huertos' });
}

function pageBedField(): HTMLElement {
  return screen.getAllByRole('combobox', { name: 'Bancal' })[0];
}

function optionTexts(select: HTMLElement): string {
  return within(select)
    .getAllByRole('option')
    .map((option) => option.textContent)
    .join('|');
}

describe('JournalPage garden filter', () => {
  it.each([
    ['Mis huertos', LOCATION_PERMISSIONS.owner],
    ['Compartidos conmigo', LOCATION_PERMISSIONS.editor]
  ])('asks for «%s» in both panels', async (label, permission) => {
    const { user, probe } = renderSplit();
    const field = await gardenField();
    expect(field).toHaveDisplayValue('Todos los huertos');

    await user.selectOptions(field, label);

    await waitFor(() => expect(probe.search).toBe(`?permission=${permission}`));
    await waitFor(() =>
      expect(journalMocks.getCultivationLogPage).toHaveBeenLastCalledWith(
        expect.objectContaining({ permission })
      )
    );
    expect(journalMocks.getReminderPage).toHaveBeenLastCalledWith(
      expect.objectContaining({ permission })
    );
  });

  it('keeps the choice of the address after a reload', async () => {
    renderSplit('?permission=editor');

    expect(await gardenField()).toHaveDisplayValue('Compartidos conmigo');
  });

  it('does not appear when nobody shares a location', async () => {
    journalMocks.getAllLocations.mockResolvedValue([]);

    renderSplit();
    await within(logPanel()).findByText('Aún no has anotado ninguna labor.');

    expect(
      screen.queryByRole('combobox', { name: 'Huertos' })
    ).not.toBeInTheDocument();
  });

  it('limits the beds and the crops of the page to the chosen gardens', async () => {
    renderSplit('?permission=editor');
    const crops = await within(logPanel()).findByRole('combobox', {
      name: 'Cultivo'
    });

    await waitFor(() => expect(optionTexts(crops)).toContain('Rosa'));
    expect(optionTexts(crops)).not.toContain('Cherry');
    expect(optionTexts(pageBedField())).toContain('Bancal prestado');
    expect(optionTexts(pageBedField())).not.toContain('Bancal norte');
  });

  it('drops the chosen bed that is outside the gardens', async () => {
    const { user, probe } = renderSplit(`?bed=${LOG_BED_ID}`);

    await user.selectOptions(await gardenField(), 'Compartidos conmigo');

    await waitFor(() => expect(probe.search).toBe('?permission=editor'));
    expect(pageBedField()).toHaveDisplayValue('Todos los bancales');
  });

  it('offers every bed in the form', async () => {
    const { user } = renderSplit('?permission=editor');
    await within(logPanel()).findByText(EMPTY_GARDENS);

    await user.click(
      within(logPanel()).getAllByRole('button', { name: 'Anotar labor' })[0]
    );
    const form = await screen.findByRole('dialog');

    const beds = optionTexts(
      within(form).getByRole('combobox', { name: 'Bancal' })
    );
    expect(beds).toContain('Bancal norte');
    expect(beds).toContain('Bancal prestado');
  });

  it.each([
    [
      '?permission=editor',
      EMPTY_GARDENS,
      'Ningún recordatorio en los huertos elegidos.'
    ],
    [
      `?permission=editor&bed=${LOG_OTHER_BED_ID}`,
      'Ninguna labor en este bancal.',
      'No hay recordatorios en este bancal.'
    ],
    [
      '?permission=editor&logType=harvest',
      'Ninguna labor cumple estos filtros.',
      'Ningún recordatorio en los huertos elegidos.'
    ],
    [
      `?permission=editor&bed=${LOG_OTHER_BED_ID}&logType=harvest`,
      'Ninguna labor cumple estos filtros.',
      'No hay recordatorios en este bancal.'
    ]
  ])('with %s, explains the narrowest filter', async (search, log, agenda) => {
    renderSplit(search);

    expect(await within(logPanel()).findByText(log)).toBeVisible();
    expect(await within(agendaPanel()).findByText(agenda)).toBeVisible();
  });

  it.each([
    ['cultivation log', logPanel],
    ['agenda', agendaPanel]
  ])('goes back to every garden from the %s', async (_name, panel) => {
    const { user, probe } = renderSplit('?permission=editor');
    const button = await waitFor(() =>
      within(panel()).getByRole('button', { name: 'Ver todos los huertos' })
    );

    await user.click(button);

    await waitFor(() => expect(probe.search).toBe(''));
    expect(screen.getByRole('heading', { name: 'Diario' })).toHaveFocus();
  });

  it('moves the focus to the title when the filter disappears', async () => {
    journalMocks.getAllLocations.mockResolvedValue([]);
    const { user } = renderSplit('?permission=owner');

    await user.selectOptions(await gardenField(), 'Todos los huertos');

    await waitFor(() =>
      expect(
        screen.queryByRole('combobox', { name: 'Huertos' })
      ).not.toBeInTheDocument()
    );
    expect(screen.getByRole('heading', { name: 'Diario' })).toHaveFocus();
  });

  it('keeps the focus on the filter while it stays', async () => {
    const { user, probe } = renderSplit('?permission=owner');
    const field = await gardenField();
    await waitFor(() =>
      expect(optionTexts(pageBedField())).toContain('Bancal norte')
    );
    await within(logPanel()).findByText(EMPTY_GARDENS);

    await user.selectOptions(field, 'Todos los huertos');

    await waitFor(() => expect(probe.search).toBe(''));
    expect(field).toHaveFocus();
  });
});
