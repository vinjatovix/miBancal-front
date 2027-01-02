import { screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { getReminderPage } from '../../../src/services/reminders.service';
import { ApiError } from '../../../src/shared/errors/ApiError';
import { NetworkError } from '../../../src/shared/errors/NetworkError';
import type { CultivationLogEntry } from '../../../src/types/CultivationLog/CultivationLogEntry';
import {
  buildBedHarvestEntry,
  buildEntryOfEachType,
  buildHarvestEntry,
  buildWateringEntry,
  LOG_DELETED_BED_ID,
  logEntryId
} from '../../fixtures/cultivationLog/buildCultivationLogEntry';
import { buildCultivationLogPage } from '../../fixtures/cultivationLog/buildCultivationLogPage';
import { RECORDED_BED } from '../../fixtures/cultivationLog/recordedNames';
import { UNKNOWN_TYPE_ENTRY } from '../../fixtures/cultivationLog/unknownValueEntries';
import { buildCompletedReminder } from '../../fixtures/reminders/buildReminder';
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
});

afterEach(() => {
  tearDownCultivationLogPage();
});

async function readyToDelete(dialog: HTMLElement): Promise<HTMLElement> {
  const button = within(dialog).getByRole('button', { name: 'Borrar' });
  await waitFor(() => expect(button).toBeEnabled());
  return button;
}

function serveEntries(entries: readonly CultivationLogEntry[]): void {
  logPageMocks.getCultivationLogPage.mockResolvedValue(
    buildCultivationLogPage(entries)
  );
}

describe('CultivationLogPage deletion', () => {
  it('offers to delete every type and an unknown one, never to edit', async () => {
    const entries = [...buildEntryOfEachType(), UNKNOWN_TYPE_ENTRY];
    serveEntries(entries);

    renderCultivationLogPage();

    await waitFor(() =>
      expect(screen.getAllByRole('article')).toHaveLength(entries.length)
    );
    for (const article of screen.getAllByRole('article')) {
      expect(
        within(article).getByRole('button', { name: /^Borrar / })
      ).toBeInTheDocument();
    }
    expect(
      screen.queryByRole('button', { name: /editar/i })
    ).not.toBeInTheDocument();
  });

  it('gives a different name to two harvests of the same day and bed', async () => {
    serveEntries([
      buildHarvestEntry({ id: logEntryId(1), date: '2026-07-10' }),
      buildBedHarvestEntry({ id: logEntryId(2), date: '2026-07-10' })
    ]);

    renderCultivationLogPage();

    expect(
      await screen.findByRole('button', {
        name: 'Borrar cosecha de Tomate Cherry del 10 de julio en Bancal norte'
      })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', {
        name: 'Borrar cosecha de Judía del 10 de julio en Bancal norte'
      })
    ).toBeInTheDocument();
  });

  it('names a deleted bed without its mark in the button and the confirmation', async () => {
    serveEntries([
      buildWateringEntry({ bedId: LOG_DELETED_BED_ID, ...RECORDED_BED })
    ]);
    const { user } = renderCultivationLogPage();
    expect(await screen.findByText('borrado')).toBeInTheDocument();
    const opener = screen.getByRole('button', { name: /^Borrar / });

    await user.click(opener);

    const dialog = screen.getByRole('alertdialog');
    expect(opener).toHaveAccessibleName(
      'Borrar riego del 9 de diciembre en Bancal norte · Huerto de casa'
    );
    expect(dialog).toHaveTextContent('Bancal norte · Huerto de casa');
    expect(within(dialog).queryByText('borrado')).not.toBeInTheDocument();
    expect(dialog).not.toHaveTextContent('Huerto de casa borrado');
  });

  it('names both names of a renamed bed in the button and the confirmation', async () => {
    serveEntries([buildWateringEntry({ bedName: 'Bancal viejo' })]);
    const { user } = renderCultivationLogPage();

    await user.click(
      await screen.findByRole('button', {
        name: 'Borrar riego del 9 de diciembre en Bancal viejo (ahora «Bancal norte»)'
      })
    );

    expect(screen.getByRole('alertdialog')).toHaveTextContent(
      'Bancal viejo (ahora «Bancal norte»)'
    );
  });

  it('removes the entry and the day it leaves empty', async () => {
    const lonely = buildWateringEntry({
      id: logEntryId(1),
      date: '2026-07-10'
    });
    const kept = buildWateringEntry({ id: logEntryId(2) });
    serveEntries([kept, lonely]);
    logPageMocks.deleteCultivationLogEntry.mockImplementation(() => {
      serveEntries([kept]);
      return Promise.resolve();
    });
    const { user } = renderCultivationLogPage();

    await user.click(
      await screen.findByRole('button', {
        name: 'Borrar riego del 10 de julio en Bancal norte'
      })
    );
    const dialog = screen.getByRole('alertdialog', {
      name: '¿Borrar esta labor?'
    });
    await user.click(await readyToDelete(dialog));

    await waitFor(() => expect(screen.getAllByRole('article')).toHaveLength(1));
    expect(logPageMocks.deleteCultivationLogEntry).toHaveBeenCalledWith(
      lonely.id,
      {
        reopensReminders: false
      }
    );
    expect(
      screen.queryByRole('heading', { name: 'viernes, 10 de julio' })
    ).not.toBeInTheDocument();
    expect(screen.getAllByText('Labor borrada.').length).toBeGreaterThan(0);
    await waitFor(() =>
      expect(
        screen.getByRole('heading', { level: 2, name: 'Cuaderno de cultivo' })
      ).toHaveFocus()
    );
  });

  it('cancels without a request and gives the focus back', async () => {
    serveEntries([buildWateringEntry()]);
    const { user } = renderCultivationLogPage();
    const opener = await screen.findByRole('button', { name: /^Borrar / });

    await user.click(opener);
    await user.click(
      within(screen.getByRole('alertdialog')).getByRole('button', {
        name: 'Cancelar'
      })
    );

    await waitFor(() => expect(opener).toHaveFocus());
    expect(logPageMocks.deleteCultivationLogEntry).not.toHaveBeenCalled();
  });

  it('blocks the confirmation while the deletion is on its way', async () => {
    serveEntries([buildWateringEntry()]);
    let finishDeletion: () => void = () => undefined;
    logPageMocks.deleteCultivationLogEntry.mockReturnValue(
      new Promise<void>((resolve) => {
        finishDeletion = resolve;
      })
    );
    const { user } = renderCultivationLogPage();

    await user.click(await screen.findByRole('button', { name: /^Borrar / }));
    const dialog = screen.getByRole('alertdialog');
    await user.click(await readyToDelete(dialog));

    expect(
      await within(dialog).findByRole('button', { name: 'Borrando…' })
    ).toBeDisabled();
    expect(
      within(dialog).getByRole('button', { name: 'Cancelar' })
    ).toBeDisabled();
    finishDeletion();
    await waitFor(() => expect(dialog).not.toBeInTheDocument());
  });

  it('keeps the entry and the confirmation when the deletion fails', async () => {
    serveEntries([buildWateringEntry()]);
    logPageMocks.deleteCultivationLogEntry.mockRejectedValue(
      new ApiError('boom', 500)
    );
    const { user } = renderCultivationLogPage();

    await user.click(await screen.findByRole('button', { name: /^Borrar / }));
    const dialog = screen.getByRole('alertdialog');
    await user.click(await readyToDelete(dialog));

    expect(
      (await screen.findAllByText('No hemos podido borrar la labor.')).length
    ).toBeGreaterThan(0);
    expect(dialog).toBeInTheDocument();
    expect(screen.getByRole('article')).toBeInTheDocument();
  });

  it('sends its reminder back to pending and refreshes the agenda', async () => {
    serveEntries([buildWateringEntry()]);
    logPageMocks.getLogDeletionPreview.mockResolvedValue({
      reopenableReminders: [buildCompletedReminder()]
    });
    logPageMocks.deleteCultivationLogEntry.mockResolvedValue(undefined);
    const { user } = renderCultivationLogPage();
    await user.click(await screen.findByRole('button', { name: /^Borrar / }));
    const choice = await screen.findByRole('button', {
      name: 'Borrar y volver a pendiente'
    });
    vi.mocked(getReminderPage).mockClear();

    await user.click(choice);

    expect(
      await screen.findByText(
        'Labor borrada. Lo que cerró en la agenda vuelve a estar pendiente.'
      )
    ).toBeInTheDocument();
    expect(logPageMocks.deleteCultivationLogEntry).toHaveBeenCalledWith(
      logEntryId(1),
      { reopensReminders: true }
    );
    await waitFor(() => expect(getReminderPage).toHaveBeenCalled());
  });

  it('refreshes the agenda when the answer of the deletion was lost', async () => {
    serveEntries([buildWateringEntry()]);
    logPageMocks.getLogDeletionPreview
      .mockResolvedValueOnce({
        reopenableReminders: [buildCompletedReminder()]
      })
      .mockRejectedValue(new ApiError('gone', 404));
    logPageMocks.deleteCultivationLogEntry
      .mockRejectedValueOnce(new NetworkError(new Error('offline')))
      .mockRejectedValue(new ApiError('gone', 404));
    const { user } = renderCultivationLogPage();
    await user.click(await screen.findByRole('button', { name: /^Borrar / }));
    await user.click(
      await screen.findByRole('button', { name: 'Borrar y volver a pendiente' })
    );
    const again = await screen.findByRole('button', { name: 'Borrar' });
    await waitFor(() => expect(again).toBeEnabled());
    vi.mocked(getReminderPage).mockClear();

    await user.click(again);

    expect(
      await screen.findByText('Esa labor ya no existe.')
    ).toBeInTheDocument();
    await waitFor(() => expect(getReminderPage).toHaveBeenCalled());
  });

  it('deletes as always when the entry is no longer there to check', async () => {
    serveEntries([buildWateringEntry()]);
    logPageMocks.getLogDeletionPreview.mockRejectedValue(
      new ApiError('gone', 404)
    );
    logPageMocks.deleteCultivationLogEntry.mockRejectedValue(
      new ApiError('gone', 404)
    );
    const { user } = renderCultivationLogPage();
    await user.click(await screen.findByRole('button', { name: /^Borrar / }));

    await user.click(await readyToDelete(screen.getByRole('alertdialog')));

    expect(
      await screen.findByText('Esa labor ya no existe.')
    ).toBeInTheDocument();
  });
});
