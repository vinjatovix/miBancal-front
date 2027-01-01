import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import '../../../../src/i18n/messages/cultivationLog';
import LogEntryCard from '../../../../src/pages/cultivationLog/components/LogEntryCard/LogEntryCard';
import type { LogEntryView } from '../../../../src/pages/cultivationLog/utils/logEntryView';
import { LOG_GARDEN_STATUSES } from '../../../../src/pages/cultivationLog/utils/logGarden';
import {
  buildBedHarvestEntry,
  buildCropSetHarvestEntry,
  buildCropHandoverEntry,
  buildFertilizationEntry,
  buildHandoverEntry,
  buildHarvestEntry,
  buildPrickingOutEntry,
  buildPruningEntry,
  buildRecoveryEntry,
  buildSeedlingPlantingEntry,
  buildThinningEntry,
  buildTransplantEntry,
  buildTransplantSetEntry,
  buildTreatmentEntry,
  buildWateringEntry,
  LOG_ABSENT_BED_ID,
  LOG_BEAN_ID,
  LOG_CROP_ID,
  LOG_DELETED_BED_ID,
  LOG_OTHER_BED_ID,
  LOG_RETIRED_CROP_ID,
  LOG_TOMATO_ID,
  logEntryId
} from '../../../fixtures/cultivationLog/buildCultivationLogEntry';
import { buildLogEntryView } from '../../../fixtures/cultivationLog/buildLogEntryView';
import {
  buildLogIndex,
  buildPlantSummary,
  LOG_PLANTS
} from '../../../fixtures/cultivationLog/buildLogGarden';
import {
  buildGardenInputCatalog,
  buildLogNames
} from '../../../fixtures/cultivationLog/buildLogNames';
import {
  RECORDED_BED,
  RECORDED_NAMES
} from '../../../fixtures/cultivationLog/recordedNames';
import {
  UNKNOWN_DIRECTION_ENTRY,
  UNKNOWN_TYPE_ENTRY
} from '../../../fixtures/cultivationLog/unknownValueEntries';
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

function bedLineOf(card: HTMLElement): string | null | undefined {
  return within(card).getAllByRole('paragraph').at(-1)?.textContent;
}

function setOfSpecies(plantId: string, count: number) {
  const cropsSnapshot = Array.from({ length: count }, (_, index) => ({
    plantInstanceId: `${plantId}-${index}`,
    plantId
  }));
  return {
    plantInstanceIds: cropsSnapshot.map((crop) => crop.plantInstanceId),
    cropsSnapshot
  };
}

function namesWithPlant(plantId: string, name: string) {
  return buildLogNames({
    plantsById: new Map([
      ...LOG_PLANTS,
      [plantId, buildPlantSummary(plantId, name)]
    ])
  });
}

const DELETED_BED_WATERING = buildWateringEntry({
  bedId: LOG_DELETED_BED_ID,
  ...RECORDED_BED
});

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

  it('tells who handed over a bed without marks nor author line', () => {
    const card = renderCard(
      buildLogEntryView(
        buildHandoverEntry({
          bedId: LOG_DELETED_BED_ID,
          cropsSnapshot: [
            { plantInstanceId: LOG_CROP_ID, plantId: LOG_TOMATO_ID }
          ]
        })
      )
    );

    expect(within(card).getByText('ana entregó «Maceta grande»')).toBeVisible();
    expect(detailsOf(card)).toEqual(['Tomate · 1 planta']);
    expect(card).not.toHaveTextContent(/borrado|retirado|Anotada por/);
  });

  it('names a plant that was handed over without marking it as retired', () => {
    const { cropsById } = buildLogIndex({
      kept: [buildCropHistoryEntry({ endReason: 'handed_over' })]
    });
    const card = renderCard(
      buildLogEntryView(
        buildCropHandoverEntry({
          plantInstanceId: LOG_RETIRED_CROP_ID,
          cropsSnapshot: [
            { plantInstanceId: LOG_RETIRED_CROP_ID, plantId: LOG_BEAN_ID }
          ]
        }),
        buildLogNames({ cropsById }),
        { currentUsername: 'ana' }
      )
    );

    expect(within(card).getByText('Entregaste «Judía»')).toBeVisible();
    expect(bedLineOf(card)).toBe('Bancal norte');
    expect(card).not.toHaveTextContent(/retirado|Anotada por/);
  });

  it('shows only the bed of a handover with an unknown direction', () => {
    const card = renderCard(buildLogEntryView(UNKNOWN_DIRECTION_ENTRY));

    expect(card).toHaveAccessibleName('Entrega, Maceta grande');
    expect(within(card).getByText('Maceta grande')).toBeVisible();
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

  it('names an unknown crop by its recorded species alone', () => {
    const card = renderCard(
      buildLogEntryView(
        buildHarvestEntry({
          plantInstanceId: LOG_RETIRED_CROP_ID,
          cropsSnapshot: RECORDED_NAMES.cropsSnapshot
        })
      )
    );

    expect(card).toHaveAccessibleName('Cosecha, Tomate, Bancal norte');
    expect(within(card).getByText('Tomate')).toBeInTheDocument();
    expect(card).not.toHaveTextContent(/sembrado|retirado/);
  });

  it('names a deleted bed and marks it outside of the accessible name', () => {
    const card = renderCard(buildLogEntryView(DELETED_BED_WATERING));

    expect(bedLineOf(card)).toBe('Bancal norte · Huerto de casa borrado');
    expect(within(card).getByText('borrado')).toHaveClass('badge');
    expect(card).toHaveAccessibleName('Riego, Bancal norte · Huerto de casa');
  });

  it('names a renamed bed by both names, without the mark', () => {
    const card = renderCard(
      buildLogEntryView(buildWateringEntry({ bedName: 'Bancal viejo' }))
    );

    expect(bedLineOf(card)).toBe('Bancal viejo (ahora «Bancal norte»)');
    expect(card).toHaveAccessibleName(
      'Riego, Bancal viejo (ahora «Bancal norte»)'
    );
  });

  it.each([
    [
      'only the origin',
      buildTransplantEntry({
        ...RECORDED_NAMES,
        bedName: 'Bancal sur',
        details: { fromBedId: LOG_DELETED_BED_ID, toBedId: LOG_OTHER_BED_ID }
      }),
      ['Semillero borrado', 'Bancal sur']
    ],
    [
      'only the destination',
      buildTransplantEntry({
        ...RECORDED_NAMES,
        originBedName: 'Bancal sur',
        bedId: LOG_DELETED_BED_ID,
        details: { fromBedId: LOG_OTHER_BED_ID, toBedId: LOG_DELETED_BED_ID }
      }),
      ['Bancal sur', 'Bancal norte · Huerto de casa borrado']
    ],
    [
      'both beds',
      buildTransplantEntry({
        ...RECORDED_NAMES,
        bedId: LOG_ABSENT_BED_ID,
        details: { fromBedId: LOG_DELETED_BED_ID, toBedId: LOG_ABSENT_BED_ID }
      }),
      ['Semillero borrado', 'Bancal norte · Huerto de casa borrado']
    ]
  ])('marks %s of a transplant as deleted', (_label, entry, places) => {
    const card = renderCard(buildLogEntryView(entry));

    expect(detailsOf(card)).toEqual(places);
  });

  it('names an absent bed without the mark when the beds failed', () => {
    const card = renderCard(
      buildLogEntryView(
        DELETED_BED_WATERING,
        buildLogNames({ bedsStatus: LOG_GARDEN_STATUSES.error })
      )
    );

    expect(bedLineOf(card)).toBe('Bancal norte · Huerto de casa');
  });

  it('shows a deleted bed as not available', () => {
    const card = renderCard(
      buildLogEntryView(buildWateringEntry({ bedId: LOG_DELETED_BED_ID }))
    );

    expect(card).toHaveAccessibleName('Riego, bancal no disponible');
    expect(bedLineOf(card)).toBe('bancal no disponible');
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

  it('renders card header with subject {species} · {count} plantas for crop sets', () => {
    const entry = buildCropSetHarvestEntry();
    const view = buildLogEntryView(entry);

    const card = renderCard(view);

    expect(card).toHaveAccessibleName(
      'Cosecha, Tomate · 2 plantas, Bancal norte'
    );
    expect(within(card).getByText('Tomate · 2 plantas')).toBeInTheDocument();
  });

  it('renders card header naming all species when a crop set contains multiple species', () => {
    const entry = buildCropSetHarvestEntry({
      cropsSnapshot: [
        { plantInstanceId: LOG_CROP_ID, plantId: LOG_TOMATO_ID },
        { plantInstanceId: LOG_RETIRED_CROP_ID, plantId: LOG_BEAN_ID }
      ]
    });
    const view = buildLogEntryView(entry);

    const card = renderCard(view);

    expect(card).toHaveAccessibleName(
      'Cosecha, Tomate y Judía · 2 plantas, Bancal norte'
    );
    expect(
      within(card).getByText('Tomate y Judía · 2 plantas')
    ).toBeInTheDocument();
  });

  it('renders card header with species count when a crop set contains more than two species', () => {
    const entry = buildCropSetHarvestEntry({
      plantInstanceIds: [LOG_CROP_ID, LOG_RETIRED_CROP_ID, 'crop-lettuce-1'],
      cropsSnapshot: [
        { plantInstanceId: LOG_CROP_ID, plantId: LOG_TOMATO_ID },
        { plantInstanceId: LOG_RETIRED_CROP_ID, plantId: LOG_BEAN_ID },
        { plantInstanceId: 'crop-lettuce-1', plantId: 'plant-lettuce' }
      ]
    });
    const view = buildLogEntryView(entry);

    const card = renderCard(view);

    expect(card).toHaveAccessibleName(
      'Cosecha, 3 especies · 3 plantas, Bancal norte'
    );
    expect(
      within(card).getByText('3 especies · 3 plantas')
    ).toBeInTheDocument();
  });

  it('shows the origin and the destination of a pricking out without repeating the bed', () => {
    const card = renderCard(buildLogEntryView(buildPrickingOutEntry()));

    expect(card).toHaveAccessibleName(
      'Repicado, Tomate · 2 plantas, Bancal sur'
    );
    expect(detailsOf(card)).toEqual(['Bancal norte', 'Bancal sur']);
    expect(within(card).getAllByText('Bancal sur')).toHaveLength(1);
  });

  it('shows the plants and both beds of a transplant of several plants', () => {
    const card = renderCard(
      buildLogEntryView(
        buildTransplantSetEntry(setOfSpecies('lettuce', 4)),
        namesWithPlant('lettuce', 'Lechuga')
      )
    );

    expect(card).toHaveAccessibleName(
      'Trasplante, Lechuga · 4 plantas, Bancal sur'
    );
    expect(within(card).getByText('Lechuga · 4 plantas')).toBeVisible();
    expect(
      within(card)
        .getAllByRole('term')
        .map((term) => term.textContent)
    ).toEqual(['Desde', 'Hasta']);
    expect(detailsOf(card)).toEqual(['Bancal norte', 'Bancal sur']);
    expect(within(card).getAllByText('Bancal sur')).toHaveLength(1);
  });

  it('shows the species and the number of plants of a thinning', () => {
    const card = renderCard(
      buildLogEntryView(
        buildThinningEntry(setOfSpecies('radish', 4)),
        namesWithPlant('radish', 'Rabanito')
      )
    );

    expect(within(card).getByText('Aclareo')).toBeVisible();
    expect(within(card).getByText('Rabanito · 4 plantas')).toBeVisible();
    expect(bedLineOf(card)).toBe('Bancal norte');
  });

  it('shows the species, the bed and the nursery of some bought seedlings', () => {
    const card = renderCard(
      buildLogEntryView(
        buildSeedlingPlantingEntry({
          ...setOfSpecies('strawberry', 6),
          details: { nursery: 'Vivero del barrio' }
        }),
        namesWithPlant('strawberry', 'Fresa')
      )
    );

    expect(within(card).getByText('Trasplante desde vivero')).toBeVisible();
    expect(within(card).getByText('Fresa · 6 plantas')).toBeVisible();
    expect(bedLineOf(card)).toBe('Bancal norte');
    expect(within(card).getByRole('term')).toHaveTextContent('Vivero');
    expect(detailsOf(card)).toEqual(['Vivero del barrio']);
  });

  it('allows deleting crop set entry when user has permission', async () => {
    const user = userEvent.setup();
    const onDelete = vi.fn();
    const entry = buildCropSetHarvestEntry();
    const view = buildLogEntryView(entry);

    renderWithProviders(
      <LogEntryCard view={view} today={TODAY} onDelete={onDelete} />
    );
    await user.click(screen.getByRole('button', { name: /Borrar/ }));

    expect(onDelete).toHaveBeenCalledWith(view);
  });
});
