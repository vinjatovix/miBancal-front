import { describe, expect, it } from 'vitest';

import { t } from '../../../../src/i18n/core/t';
import '../../../../src/i18n/messages/cultivationLog';
import { toLogEntryView } from '../../../../src/pages/cultivationLog/utils/logEntryView';
import {
  LOG_GARDEN_STATUSES,
  NAME_STATUSES
} from '../../../../src/pages/cultivationLog/utils/logGarden';
import type { LogNames } from '../../../../src/pages/cultivationLog/utils/logNames';
import type { CultivationLogEntry } from '../../../../src/types/CultivationLog/CultivationLogEntry';
import {
  buildBedHarvestEntry,
  buildFertilizationEntry,
  buildHarvestEntry,
  buildRecoveryEntry,
  buildTransplantEntry,
  buildWateringEntry,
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
import { RECORDED_BED } from '../../../fixtures/cultivationLog/recordedNames';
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

function bedOf(
  entry: CultivationLogEntry,
  bedsStatus: LogNames['bedsStatus'] = LOG_GARDEN_STATUSES.success
) {
  return toLogEntryView(entry, buildLogNames({ bedsStatus })).bed;
}

describe('names', () => {
  const unknownCrop = buildHarvestEntry({
    plantInstanceId: LOG_RETIRED_CROP_ID
  });

  it('finds the bed, the crop and the species', () => {
    expect(toLogEntryView(buildHarvestEntry(), buildLogNames())).toMatchObject({
      bed: { status: NAME_STATUSES.found, value: { name: 'Bancal norte' } },
      crop: { status: NAME_STATUSES.found, value: { plantName: 'Tomate' } }
    });
    expect(
      toLogEntryView(buildBedHarvestEntry(), buildLogNames()).species
    ).toEqual({ status: NAME_STATUSES.found, value: 'Judía' });
  });

  it('waits for the names that are still loading', () => {
    const names = buildLogNames({
      bedsById: new Map(),
      cropsById: new Map(),
      plantsById: new Map(),
      bedsStatus: LOG_GARDEN_STATUSES.loading,
      areCropsLoading: true,
      arePlantsLoading: true,
      gardenInputs: buildGardenInputCatalog({
        bySlug: new Map(),
        isLoading: true
      }),
      anomalies: buildAnomalyCatalog({ bySlug: new Map(), isLoading: true })
    });

    expect(toLogEntryView(buildHarvestEntry(), names)).toMatchObject({
      bed: { status: NAME_STATUSES.loading },
      crop: { status: NAME_STATUSES.loading }
    });
    expect(toLogEntryView(buildBedHarvestEntry(), names).species).toEqual({
      status: NAME_STATUSES.loading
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
    ).toEqual({ status: NAME_STATUSES.loading });
  });

  it('reports the names nobody can give', () => {
    const view = toLogEntryView(
      { ...unknownCrop, bedId: LOG_DELETED_BED_ID },
      buildLogNames({ plantsById: new Map() })
    );

    expect(view.bed).toEqual({ status: NAME_STATUSES.unavailable });
    expect(view.crop).toEqual({ status: NAME_STATUSES.unavailable });
  });

  it('marks a retired crop', () => {
    const { cropsById } = buildLogIndex({ kept: [buildCropHistoryEntry()] });

    expect(
      toLogEntryView(unknownCrop, buildLogNames({ cropsById })).crop
    ).toMatchObject({
      status: NAME_STATUSES.found,
      value: { plantName: 'Judía', isRetired: true }
    });
  });

  it('keeps the species of the harvest of a deleted bed', () => {
    const view = toLogEntryView(
      buildBedHarvestEntry({ bedId: LOG_DELETED_BED_ID }),
      buildLogNames()
    );

    expect(view.bed).toEqual({ status: NAME_STATUSES.unavailable });
    expect(view.species).toEqual({
      status: NAME_STATUSES.found,
      value: 'Judía'
    });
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

describe('the bed of an entry', () => {
  it.each([
    [
      'its location',
      RECORDED_BED,
      { name: 'Bancal norte', locationName: 'Huerto de casa' }
    ],
    ['no location', { bedName: 'Bancal norte' }, { name: 'Bancal norte' }],
    [
      'a blank location',
      { bedName: 'Bancal norte', locationName: '  ' },
      { name: 'Bancal norte' }
    ]
  ])('names a deleted bed recorded with %s', (_label, recorded, bed) => {
    const entry = buildWateringEntry({
      bedId: LOG_DELETED_BED_ID,
      ...recorded
    });

    expect(bedOf(entry)).toEqual({
      status: NAME_STATUSES.found,
      value: { ...bed, isDeleted: true }
    });
    expect(bedOf(entry, LOG_GARDEN_STATUSES.error)).toEqual({
      status: NAME_STATUSES.found,
      value: { ...bed, isDeleted: false }
    });
    expect(bedOf(entry, LOG_GARDEN_STATUSES.loading)).toEqual({
      status: NAME_STATUSES.loading
    });
  });

  it.each([
    ['no name', {}],
    ['an empty name', { bedName: '' }],
    ['a blank name', { bedName: '   ' }],
    ['only a location', { locationName: 'Huerto de casa' }]
  ])('cannot name a deleted bed recorded with %s', (_label, recorded) => {
    const entry = buildWateringEntry({
      bedId: LOG_DELETED_BED_ID,
      ...recorded
    });

    expect(bedOf(entry)).toEqual({ status: NAME_STATUSES.unavailable });
    expect(bedOf(entry, LOG_GARDEN_STATUSES.error)).toEqual({
      status: NAME_STATUSES.unavailable
    });
  });

  it.each([
    ['with recorded names', RECORDED_BED],
    ['without recorded names', {}]
  ])('names an active bed %s, without location', (_label, recorded) => {
    expect(bedOf(buildWateringEntry(recorded))).toEqual({
      status: NAME_STATUSES.found,
      value: { name: 'Bancal norte', isDeleted: false }
    });
  });
});
