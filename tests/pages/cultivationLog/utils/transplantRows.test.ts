import { describe, expect, it } from 'vitest';

import '../../../../src/i18n/messages/cultivationLog';
import { LOG_GARDEN_STATUSES } from '../../../../src/pages/cultivationLog/utils/logGarden';
import type { LogNames } from '../../../../src/pages/cultivationLog/utils/logNames';
import { transplantRows } from '../../../../src/pages/cultivationLog/utils/transplantRows';
import { LOCATION_PERMISSIONS } from '../../../../src/types/Location/Location';

function makeNames(overrides: Partial<LogNames> = {}): LogNames {
  return {
    bedsById: new Map(),
    cropsById: new Map(),
    plantsById: new Map(),
    bedsStatus: LOG_GARDEN_STATUSES.success,
    areSharedBedsLoading: false,
    areCropsLoading: false,
    arePlantsLoading: false,
    gardenInputs: {
      items: [],
      bySlug: new Map(),
      isLoading: false,
      error: null,
      retry: () => {}
    },
    anomalies: {
      items: [],
      bySlug: new Map(),
      isLoading: false,
      error: null,
      retry: () => {}
    },
    ...overrides
  };
}

describe('transplantRows', () => {
  it('returns fromBed and toBed rows when both sides are visible', () => {
    const names = makeNames();
    const rows = transplantRows(
      {
        details: { fromBedId: 'bed-1', toBedId: 'bed-2' },
        originBedName: 'Bancal Origen',
        bedName: 'Bancal Destino',
        locationName: 'Huerto Norte'
      },
      names
    );

    expect(rows).toHaveLength(2);
    expect(rows[0]?.labelKey).toBe('cultivationLog.entry.labels.fromBed');
    expect(rows[0]?.value).toBe('Bancal Origen');
    expect(rows[1]?.labelKey).toBe('cultivationLog.entry.labels.toBed');
    expect(rows[1]?.value).toBe('Bancal Destino · Huerto Norte');
  });

  it.each([
    [
      'destination',
      { fromBedId: 'bed-1' },
      ['Bancal 1 · Huerto Ajeno', 'Un huerto no compartido contigo']
    ],
    [
      'origin',
      { toBedId: 'bed-1' },
      ['Un huerto no compartido contigo', 'Bancal 1 · Huerto Ajeno']
    ]
  ])('says that a hidden %s is not shared', (_side, details, values) => {
    const rows = transplantRows(
      {
        details,
        bedName: 'Bancal 1',
        locationName: 'Huerto Ajeno',
        permission: LOCATION_PERMISSIONS.editor
      },
      makeNames()
    );

    expect(rows.map((row) => row.labelKey)).toEqual([
      'cultivationLog.entry.labels.fromBed',
      'cultivationLog.entry.labels.toBed'
    ]);
    expect(rows.map((row) => row.value)).toEqual(values);
  });

  it('does not mark absent shared bed as deleted on transplant row', () => {
    const names = makeNames({ bedsStatus: LOG_GARDEN_STATUSES.success });
    const rows = transplantRows(
      {
        details: { fromBedId: 'bed-absent' },
        bedName: 'Bancal Ausente',
        permission: 'editor'
      },
      names
    );

    expect(rows[0]?.isBedDeleted).toBe(false);
  });
});
