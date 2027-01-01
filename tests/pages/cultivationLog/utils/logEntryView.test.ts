import { describe, expect, it } from 'vitest';

import { t } from '../../../../src/i18n/core/t';
import '../../../../src/i18n/messages/cultivationLog';
import {
  toLogEntryView,
  UNKNOWN_LOG_VALUE
} from '../../../../src/pages/cultivationLog/utils/logEntryView';
import { NAME_STATUSES } from '../../../../src/pages/cultivationLog/utils/logGarden';
import type { LogNames } from '../../../../src/pages/cultivationLog/utils/logNames';
import type { CultivationLogEntry } from '../../../../src/types/CultivationLog/CultivationLogEntry';
import {
  buildFertilizationEntry,
  buildHarvestEntry,
  buildPruningEntry,
  buildRecoveryEntry,
  buildSowingEntry,
  buildTransplantEntry,
  buildTreatmentEntry,
  buildWateringEntry,
  buildCropSetHarvestEntry,
  LOG_CROP_ID
} from '../../../fixtures/cultivationLog/buildCultivationLogEntry';
import {
  buildPlantSummary,
  LOG_PLANTS
} from '../../../fixtures/cultivationLog/buildLogGarden';
import {
  buildAnomalyCatalog,
  buildGardenInputCatalog,
  buildLogNames
} from '../../../fixtures/cultivationLog/buildLogNames';
import {
  NON_NUMERIC_AMOUNT_ENTRY,
  UNKNOWN_METHOD_ENTRY,
  UNKNOWN_PRODUCT_ENTRY,
  UNKNOWN_SCOPE_ENTRY,
  UNKNOWN_TARGET_ENTRY,
  UNKNOWN_TYPE_ENTRY,
  UNKNOWN_UNIT_ENTRY
} from '../../../fixtures/cultivationLog/unknownValueEntries';

function rowsOf(
  entry: CultivationLogEntry,
  names: LogNames = buildLogNames()
): [string, string][] {
  return toLogEntryView(entry, names).details.map((row) => [
    t(row.labelKey),
    row.value
  ]);
}

function hrefsOf(
  entry: CultivationLogEntry,
  names: LogNames
): (string | undefined)[] {
  return toLogEntryView(entry, names).details.map((row) => row.href);
}

describe('details of each type', () => {
  it.each<{ entry: CultivationLogEntry; rows: [string, string][] }>([
    { entry: buildWateringEntry(), rows: [['Cantidad', '12,5 l']] },
    {
      entry: buildFertilizationEntry(),
      rows: [
        ['Producto', 'Purín de ortiga'],
        ['Método', 'Con el riego'],
        ['Cantidad', '2 l'],
        ['Concentración', '50 ml/l']
      ]
    },
    {
      entry: buildPruningEntry(),
      rows: [
        ['Clase', 'De mantenimiento'],
        ['Intensidad', 'Baja']
      ]
    },
    { entry: buildHarvestEntry(), rows: [['Cantidad', '800 g']] },
    {
      entry: buildTreatmentEntry(),
      rows: [
        ['Objetivo', 'Hongo'],
        ['Producto', 'Caldo bordelés'],
        ['Cantidad', '0,04 kg'],
        ['Concentración', '10 g/l'],
        ['Anomalía', 'Mildiu']
      ]
    },
    {
      entry: buildTransplantEntry(),
      rows: [
        ['Desde', 'Bancal norte'],
        ['Hasta', 'Bancal sur']
      ]
    },
    { entry: buildRecoveryEntry(), rows: [['Anomalía superada', 'Mildiu']] }
  ])('lists the rows of $entry.type in order', ({ entry, rows }) => {
    expect(rowsOf(entry)).toEqual(rows);
  });

  it('ignores the name of an origin bed in a watering', () => {
    const entry = buildWateringEntry({ originBedName: 'Semillero' });

    expect(entry.originBedName).toBe('Semillero');
    expect(rowsOf(entry)).toEqual([['Cantidad', '12,5 l']]);
  });

  it.each<{ entry: CultivationLogEntry; rows: [string, string][] }>([
    {
      entry: buildWateringEntry({ details: undefined }),
      rows: [['Cantidad', 'sin cantidad']]
    },
    {
      entry: buildHarvestEntry({ details: undefined }),
      rows: [['Cantidad', 'sin cantidad']]
    },
    { entry: buildPruningEntry({ details: undefined }), rows: [] },
    {
      entry: buildFertilizationEntry({
        details: { product: { name: 'Humus' }, method: 'soil' }
      }),
      rows: [
        ['Producto', 'Humus'],
        ['Método', 'Al suelo'],
        ['Cantidad', 'sin cantidad']
      ]
    },
    {
      entry: buildTreatmentEntry({
        details: { target: 'pest', product: { name: 'Jabón' } }
      }),
      rows: [
        ['Objetivo', 'Plaga'],
        ['Producto', 'Jabón'],
        ['Cantidad', 'sin cantidad']
      ]
    }
  ])('never invents a 0 for a bare $entry.type', ({ entry, rows }) => {
    const actual = rowsOf(entry);

    expect(actual).toEqual(rows);
    expect(actual.flat().join(' ')).not.toMatch(/0/);
  });
});

describe('unknown values', () => {
  it.each([
    ['method', UNKNOWN_METHOD_ENTRY, ['Método', 'no disponible']],
    ['unit', UNKNOWN_UNIT_ENTRY, ['Cantidad', 'no disponible']],
    ['target', UNKNOWN_TARGET_ENTRY, ['Objetivo', 'no disponible']],
    ['product', UNKNOWN_PRODUCT_ENTRY, ['Producto', 'no disponible']],
    ['amount', NON_NUMERIC_AMOUNT_ENTRY, ['Cantidad', 'no disponible']],
    [
      'amount of 0',
      buildFertilizationEntry({
        details: {
          product: { name: 'Humus' },
          method: 'soil',
          amount: { value: 0, unit: 'kg' }
        }
      }),
      ['Cantidad', 'no disponible']
    ]
  ])('reads an unknown %s as «no disponible»', (_label, entry, row) => {
    expect(rowsOf(entry)).toContainEqual(row);
  });

  it('keeps the bed and the notes of an unknown type, without details', () => {
    const view = toLogEntryView(UNKNOWN_TYPE_ENTRY, buildLogNames());

    expect(view).toMatchObject({
      type: UNKNOWN_LOG_VALUE,
      bed: { status: NAME_STATUSES.found, value: { name: 'Bancal norte' } },
      notes: 'Pincel en las flores',
      details: []
    });
  });

  it('marks an unknown scope', () => {
    const view = toLogEntryView(UNKNOWN_SCOPE_ENTRY, buildLogNames());

    expect(view.scope).toBe(UNKNOWN_LOG_VALUE);
    expect(view.crop).toBeUndefined();
  });
});

describe('crop set entries', () => {
  it('resolves species from cropsSnapshot and counts plants in cropsCount', () => {
    const entry = buildCropSetHarvestEntry();
    const names = buildLogNames();

    const view = toLogEntryView(entry, names);

    expect(view.scope).toBe('crops');
    expect(view.cropsCount).toBe(2);
    expect(view.species).toEqual({
      status: NAME_STATUSES.found,
      value: 'Tomate'
    });
    expect(view.crop).toBeUndefined();
  });

  it('names the species and counts the plants of a sowing', () => {
    const cropsSnapshot = Array.from({ length: 20 }, (_, index) => ({
      plantInstanceId: `carrot-${index}`,
      plantId: 'carrot'
    }));
    const entry = buildSowingEntry({
      plantInstanceIds: cropsSnapshot.map((crop) => crop.plantInstanceId),
      cropsSnapshot
    });
    const names = buildLogNames({
      plantsById: new Map([
        ...LOG_PLANTS,
        ['carrot', buildPlantSummary('carrot', 'Zanahoria')]
      ])
    });

    const view = toLogEntryView(entry, names);

    expect(view.cropsCount).toBe(20);
    expect(view.species).toEqual({
      status: NAME_STATUSES.found,
      value: 'Zanahoria'
    });
  });

  it('resolves species from the first plant instance when cropsSnapshot is missing', () => {
    const entry = buildCropSetHarvestEntry({
      cropsSnapshot: undefined,
      plantInstanceIds: [LOG_CROP_ID]
    });
    const names = buildLogNames();

    const view = toLogEntryView(entry, names);

    expect(view.scope).toBe('crops');
    expect(view.cropsCount).toBe(1);
    expect(view.species).toEqual({
      status: NAME_STATUSES.found,
      value: 'Tomate'
    });
  });

  it('normalizes an unknown scope to UNKNOWN_LOG_VALUE without cropsCount', () => {
    const entry = buildCropSetHarvestEntry({
      scope: 'invalid-scope' as unknown as 'crops'
    });
    const names = buildLogNames();

    const view = toLogEntryView(entry, names);

    expect(view.scope).toBe(UNKNOWN_LOG_VALUE);
    expect(view.cropsCount).toBeUndefined();
  });
});

describe('catalog links', () => {
  it('links the products and the anomalies of the catalog', () => {
    const names = buildLogNames();

    expect(hrefsOf(buildFertilizationEntry(), names)[0]).toBe(
      '/garden-inputs/purin-ortiga'
    );
    expect(hrefsOf(buildRecoveryEntry(), names)).toEqual(['/anomalies/mildiu']);
  });

  it('gives the slug without a link when the sheet is gone', () => {
    const names = buildLogNames({
      gardenInputs: buildGardenInputCatalog({ bySlug: new Map() }),
      anomalies: buildAnomalyCatalog({ bySlug: new Map() })
    });

    expect(rowsOf(buildFertilizationEntry(), names)[0]).toEqual([
      'Producto',
      'purin-ortiga (ya no está en el catálogo)'
    ]);
    expect(rowsOf(buildRecoveryEntry(), names)).toEqual([
      ['Anomalía superada', 'mildiu (ya no está en el catálogo)']
    ]);
    expect(hrefsOf(buildRecoveryEntry(), names)).toEqual([undefined]);
  });

  it('does not say a product left the catalog when the catalog failed', () => {
    const names = buildLogNames({
      gardenInputs: buildGardenInputCatalog({
        bySlug: new Map(),
        error: new Error('boom')
      })
    });

    expect(rowsOf(buildFertilizationEntry(), names)[0]).toEqual([
      'Producto',
      'purin-ortiga'
    ]);
  });
});
