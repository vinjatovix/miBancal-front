import { describe, expect, it } from 'vitest';

import { t } from '../../../../src/i18n/core/t';
import '../../../../src/i18n/messages/cultivationLog';
import { toLogEntryView } from '../../../../src/pages/cultivationLog/utils/logEntryView';
import type { LogNames } from '../../../../src/pages/cultivationLog/utils/logNames';
import type { CultivationLogEntry } from '../../../../src/types/CultivationLog/CultivationLogEntry';
import {
  buildBedHarvestEntry,
  buildFertilizationEntry,
  buildHarvestEntry,
  buildRecoveryEntry,
  buildTransplantEntry,
  LOG_DELETED_BED_ID,
  LOG_OTHER_BED_ID,
  LOG_RETIRED_CROP_ID
} from '../../../fixtures/cultivationLog/buildCultivationLogEntry';
import { buildLogIndex } from '../../../fixtures/cultivationLog/buildLogGarden';
import {
  buildAnomalyCatalog,
  buildGardenInputCatalog,
  buildLogNames
} from '../../../fixtures/cultivationLog/buildLogNames';
import { buildCropHistoryEntry } from '../../../fixtures/plantInstances/buildCropHistoryEntry';

function rowsOf(
  entry: CultivationLogEntry,
  names: LogNames = buildLogNames()
): [string, string][] {
  return toLogEntryView(entry, names).details.map((row) => [
    t(row.labelKey),
    row.value
  ]);
}

describe('names', () => {
  const unknownCrop = buildHarvestEntry({
    plantInstanceId: LOG_RETIRED_CROP_ID
  });

  it('finds the bed, the crop and the species', () => {
    expect(toLogEntryView(buildHarvestEntry(), buildLogNames())).toMatchObject({
      bed: { status: 'found', value: { name: 'Bancal norte' } },
      crop: { status: 'found', value: { plantName: 'Tomate' } }
    });
    expect(
      toLogEntryView(buildBedHarvestEntry(), buildLogNames()).species
    ).toEqual({ status: 'found', value: 'Judía' });
  });

  it('waits for the names that are still loading', () => {
    const names = buildLogNames({
      bedsById: new Map(),
      cropsById: new Map(),
      plantsById: new Map(),
      areBedsLoading: true,
      areCropsLoading: true,
      arePlantsLoading: true,
      gardenInputs: buildGardenInputCatalog({
        bySlug: new Map(),
        isLoading: true
      }),
      anomalies: buildAnomalyCatalog({ bySlug: new Map(), isLoading: true })
    });

    expect(toLogEntryView(buildHarvestEntry(), names)).toMatchObject({
      bed: { status: 'loading' },
      crop: { status: 'loading' }
    });
    expect(toLogEntryView(buildBedHarvestEntry(), names).species).toEqual({
      status: 'loading'
    });
    expect(rowsOf(buildFertilizationEntry(), names)[0]).toEqual([
      'Producto',
      'Cargando…'
    ]);
    expect(rowsOf(buildRecoveryEntry(), names)).toEqual([
      ['Anomalía superada', 'Cargando…']
    ]);
  });

  it('waits for the plant of a crop it already knows', () => {
    const { cropsById } = buildLogIndex({ plants: new Map() });

    expect(
      toLogEntryView(
        buildHarvestEntry(),
        buildLogNames({ cropsById, arePlantsLoading: true })
      ).crop
    ).toEqual({ status: 'loading' });
  });

  it('reports the names nobody can give', () => {
    const view = toLogEntryView(
      { ...unknownCrop, bedId: LOG_DELETED_BED_ID },
      buildLogNames({ plantsById: new Map() })
    );

    expect(view.bed).toEqual({ status: 'unavailable' });
    expect(view.crop).toEqual({ status: 'unavailable' });
  });

  it('marks a retired crop', () => {
    const { cropsById } = buildLogIndex({ kept: [buildCropHistoryEntry()] });

    expect(
      toLogEntryView(unknownCrop, buildLogNames({ cropsById })).crop
    ).toMatchObject({
      status: 'found',
      value: { plantName: 'Judía', isRetired: true }
    });
  });

  it('keeps the species of the harvest of a deleted bed', () => {
    const view = toLogEntryView(
      buildBedHarvestEntry({ bedId: LOG_DELETED_BED_ID }),
      buildLogNames()
    );

    expect(view.bed).toEqual({ status: 'unavailable' });
    expect(view.species).toEqual({ status: 'found', value: 'Judía' });
  });

  it.each([
    [
      'origin',
      { fromBedId: LOG_DELETED_BED_ID, toBedId: LOG_OTHER_BED_ID },
      ['bancal no disponible', 'Bancal sur']
    ],
    [
      'destination',
      { fromBedId: LOG_OTHER_BED_ID, toBedId: LOG_DELETED_BED_ID },
      ['Bancal sur', 'bancal no disponible']
    ]
  ])('reports the deleted %s of a transplant', (_label, details, values) => {
    const rows = rowsOf(buildTransplantEntry({ details }));

    expect(rows.map(([, value]) => value)).toEqual(values);
  });
});
