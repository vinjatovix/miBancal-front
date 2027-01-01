import { describe, expect, it } from 'vitest';

import '../../../../src/i18n/messages/cultivationLog';
import { t } from '../../../../src/i18n/core/t';
import { detailRowsOf } from '../../../../src/pages/cultivationLog/utils/logDetailRows';
import { buildAnomalySummary } from '../../../fixtures/anomalies/buildAnomalySummary';
import {
  buildCropHandoverEntry,
  buildHandoverEntry,
  buildMulchingEntry,
  buildPrickingOutEntry,
  buildSeedlingPlantingEntry,
  buildSoilPreparationEntry,
  buildSowingEntry,
  buildStakingEntry,
  buildThinningEntry,
  buildTreatmentEntry,
  buildWeedingEntry,
  LOG_BEAN_ID,
  LOG_OTHER_BED_ID,
  LOG_TOMATO_ID
} from '../../../fixtures/cultivationLog/buildCultivationLogEntry';
import {
  buildLogCatalog,
  buildLogNames,
  NETTLE
} from '../../../fixtures/cultivationLog/buildLogNames';
import {
  UNKNOWN_MATERIAL_ENTRY,
  UNKNOWN_SOIL_METHOD_ENTRY
} from '../../../fixtures/cultivationLog/unknownValueEntries';

const INPUT_SLUG = 'jabón potásico';
const ANOMALY_SLUG = 'araña roja';

function cropsOf(plantId: string, count: number) {
  return Array.from({ length: count }, (_, index) => ({
    plantInstanceId: `${plantId}-${index}`,
    plantId
  }));
}

describe('detailRowsOf', () => {
  it('links the garden input and the anomaly by their slugs', () => {
    const entry = buildTreatmentEntry({
      details: {
        target: 'pest',
        product: { gardenInputSlug: INPUT_SLUG },
        anomalySlug: ANOMALY_SLUG
      }
    });
    const names = buildLogNames({
      gardenInputs: buildLogCatalog([{ ...NETTLE, slug: INPUT_SLUG }]),
      anomalies: buildLogCatalog([buildAnomalySummary({ slug: ANOMALY_SLUG })])
    });

    const links = detailRowsOf(entry, names).flatMap(({ labelKey, href }) =>
      href ? [[labelKey, href]] : []
    );

    expect(links).toEqual([
      [
        'cultivationLog.entry.labels.product',
        '/garden-inputs/jab%C3%B3n%20pot%C3%A1sico'
      ],
      ['cultivationLog.entry.labels.anomaly', '/anomalies/ara%C3%B1a%20roja']
    ]);
  });

  it.each([
    ['one species', cropsOf(LOG_TOMATO_ID, 6), 'Tomate · 6 plantas'],
    [
      'two species',
      [...cropsOf(LOG_TOMATO_ID, 2), ...cropsOf(LOG_BEAN_ID, 1)],
      'Tomate y Judía · 3 plantas'
    ]
  ])(
    'lists the plants of a bed handed over with %s',
    (_label, cropsSnapshot, value) => {
      const entry = buildHandoverEntry({ cropsSnapshot });

      expect(detailRowsOf(entry, buildLogNames())).toEqual([
        { labelKey: 'cultivationLog.entry.labels.plants', value }
      ]);
    }
  );

  it.each([
    ['an empty bed', buildHandoverEntry()],
    ['a loose plant', buildCropHandoverEntry()]
  ])('has no row of plants for %s', (_label, entry) => {
    expect(detailRowsOf(entry, buildLogNames())).toEqual([]);
  });

  it.each([
    [
      'the material of a mulching',
      buildMulchingEntry({ details: { material: 'straw' } }),
      'Material',
      'Paja'
    ],
    [
      'the method of a soil preparation',
      buildSoilPreparationEntry({ details: { method: 'digging' } }),
      'Modo',
      'Cavar'
    ],
    [
      'the nursery of some bought seedlings',
      buildSeedlingPlantingEntry({
        details: { nursery: 'Vivero del barrio' }
      }),
      'Vivero',
      'Vivero del barrio'
    ],
    [
      'an unknown material',
      UNKNOWN_MATERIAL_ENTRY,
      'Material',
      'no disponible'
    ],
    ['an unknown method', UNKNOWN_SOIL_METHOD_ENTRY, 'Modo', 'no disponible']
  ])('shows %s', (_label, entry, label, value) => {
    const rows = detailRowsOf(entry, buildLogNames());

    expect(rows.map((row) => [t(row.labelKey), row.value])).toEqual([
      [label, value]
    ]);
  });

  it.each([
    ['both beds', buildPrickingOutEntry(), 'Bancal norte'],
    [
      'an origin in a garden that is not shared',
      buildPrickingOutEntry({ details: { toBedId: LOG_OTHER_BED_ID } }),
      'Un huerto no compartido contigo'
    ]
  ])('shows where a pricking out comes from with %s', (_label, entry, from) => {
    const rows = detailRowsOf(entry, buildLogNames());

    expect(rows.map((row) => [t(row.labelKey), row.value])).toEqual([
      ['Desde', from],
      ['Hasta', 'Bancal sur']
    ]);
  });

  it.each([
    ['a mulching without material', buildMulchingEntry({ details: undefined })],
    [
      'a soil preparation without method',
      buildSoilPreparationEntry({ details: undefined })
    ],
    ['a weeding', buildWeedingEntry()],
    ['a staking', buildStakingEntry()],
    ['a sowing', buildSowingEntry()],
    ['a thinning', buildThinningEntry()],
    ['bought seedlings without nursery', buildSeedlingPlantingEntry()]
  ])('has no rows for %s', (_label, entry) => {
    expect(detailRowsOf(entry, buildLogNames())).toEqual([]);
  });
});
