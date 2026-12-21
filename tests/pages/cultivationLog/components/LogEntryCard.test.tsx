import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import '../../../../src/i18n/messages/cultivationLog';
import LogEntryCard from '../../../../src/pages/cultivationLog/components/LogEntryCard/LogEntryCard';
import type { LogEntryView } from '../../../../src/pages/cultivationLog/utils/logEntryView';
import {
  buildBedHarvestEntry,
  buildFertilizationEntry,
  buildHarvestEntry,
  buildPruningEntry,
  buildRecoveryEntry,
  buildTransplantEntry,
  buildTreatmentEntry,
  buildWateringEntry,
  LOG_DELETED_BED_ID,
  LOG_RETIRED_CROP_ID,
  logEntryId
} from '../../../fixtures/cultivationLog/buildCultivationLogEntry';
import { buildLogEntryView } from '../../../fixtures/cultivationLog/buildLogEntryView';
import { buildLogIndex } from '../../../fixtures/cultivationLog/buildLogGarden';
import {
  buildGardenInputCatalog,
  buildLogNames
} from '../../../fixtures/cultivationLog/buildLogNames';
import { UNKNOWN_TYPE_ENTRY } from '../../../fixtures/cultivationLog/unknownValueEntries';
import { buildCropHistoryEntry } from '../../../fixtures/plantInstances/buildCropHistoryEntry';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';

const TODAY = '2026-12-09';

function renderCard(view: LogEntryView): HTMLElement {
  renderWithProviders(<LogEntryCard view={view} today={TODAY} />);
  return screen.getByRole('article');
}

function detailsOf(card: HTMLElement): string[] {
  return within(card)
    .queryAllByRole('definition')
    .map((detail) => detail.textContent ?? '');
}

describe('LogEntryCard', () => {
  it.each([
    [buildWateringEntry(), 'Riego, Bancal norte', ['12,5 l']],
    [
      buildFertilizationEntry(),
      'Abonado, Bancal norte',
      ['Purín de ortiga', 'Con el riego', '2 l', '50 ml/l']
    ],
    [
      buildPruningEntry(),
      'Poda, Tomate Cherry, Bancal norte',
      ['De mantenimiento', 'Baja']
    ],
    [buildHarvestEntry(), 'Cosecha, Tomate Cherry, Bancal norte', ['800 g']],
    [
      buildTreatmentEntry(),
      'Tratamiento, Bancal norte',
      ['Hongo', 'Caldo bordelés', '0,04 kg', '10 g/l', 'Mildiu']
    ],
    [
      buildTransplantEntry(),
      'Trasplante, Tomate Cherry, Bancal sur',
      ['Bancal norte', 'Bancal sur']
    ],
    [
      buildRecoveryEntry(),
      'Recuperación, Tomate Cherry, Bancal norte',
      ['Mildiu']
    ]
  ])('shows a %o', (entry, name, details) => {
    const card = renderCard(buildLogEntryView(entry));

    expect(card).toHaveAccessibleName(name);
    expect(detailsOf(card)).toEqual(details);
  });

  it('reads a watering without liters as without amount', () => {
    const card = renderCard(
      buildLogEntryView(buildWateringEntry({ details: undefined }))
    );

    expect(detailsOf(card)).toEqual(['sin cantidad']);
  });

  it('names the species of the harvest of a bed', () => {
    const card = renderCard(buildLogEntryView(buildBedHarvestEntry()));

    expect(card).toHaveAccessibleName('Cosecha, Judía, Bancal norte');
    expect(within(card).getByText('Judía')).toBeInTheDocument();
  });

  it('marks a retired crop and shows its sowing day', () => {
    const { cropsById } = buildLogIndex({ kept: [buildCropHistoryEntry()] });

    const card = renderCard(
      buildLogEntryView(
        buildHarvestEntry({ plantInstanceId: LOG_RETIRED_CROP_ID }),
        buildLogNames({ cropsById })
      )
    );

    expect(
      within(card).getByText('Judía · sembrado el 3 de abril')
    ).toBeInTheDocument();
    expect(within(card).getByText('retirado')).toBeInTheDocument();
  });

  it('shows a deleted bed as not available', () => {
    const card = renderCard(
      buildLogEntryView(buildWateringEntry({ bedId: LOG_DELETED_BED_ID }))
    );

    expect(card).toHaveAccessibleName('Riego, bancal no disponible');
  });

  it('keeps the bed and the notes of an unknown type', () => {
    const card = renderCard(buildLogEntryView(UNKNOWN_TYPE_ENTRY));

    expect(card).toHaveAccessibleName('Labor no disponible, Bancal norte');
    expect(within(card).getByText('Pincel en las flores')).toBeInTheDocument();
    expect(within(card).queryByRole('term')).not.toBeInTheDocument();
  });

  it('links a product of the catalog and names a gone one without link', () => {
    renderCard(buildLogEntryView(buildFertilizationEntry()));
    expect(
      screen.getByRole('link', { name: 'Purín de ortiga' })
    ).toHaveAttribute('href', '/garden-inputs/purin-ortiga');
  });

  it('gives two harvests of the same day and bed different names', () => {
    renderWithProviders(
      <>
        <LogEntryCard
          view={buildLogEntryView(buildHarvestEntry({ id: logEntryId(1) }))}
          today={TODAY}
        />
        <LogEntryCard
          view={buildLogEntryView(buildBedHarvestEntry({ id: logEntryId(2) }))}
          today={TODAY}
        />
      </>
    );

    const names = screen
      .getAllByRole('article')
      .map((card) => card.getAttribute('aria-label'));
    expect(new Set(names).size).toBe(2);
  });

  it('offers no way to change an entry', () => {
    const card = renderCard(
      buildLogEntryView(
        buildFertilizationEntry(),
        buildLogNames({
          gardenInputs: buildGardenInputCatalog({ bySlug: new Map() })
        })
      )
    );

    expect(
      within(card).getByText('purin-ortiga (ya no está en el catálogo)')
    ).toBeInTheDocument();
    expect(within(card).queryByRole('link')).not.toBeInTheDocument();
    expect(within(card).queryByRole('button')).not.toBeInTheDocument();
  });
});
