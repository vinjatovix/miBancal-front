import { describe, expect, it } from 'vitest';

import '../../../../src/i18n/messages/cultivationLog';
import { toLogEntryView } from '../../../../src/pages/cultivationLog/utils/logEntryView';
import { LOG_GARDEN_STATUSES } from '../../../../src/pages/cultivationLog/utils/logGarden';
import type { LogNames } from '../../../../src/pages/cultivationLog/utils/logNames';
import type { CultivationLogEntry } from '../../../../src/types/CultivationLog/CultivationLogEntry';
import {
  buildTransplantEntry,
  LOG_ABSENT_BED_ID,
  LOG_DELETED_BED_ID,
  LOG_OTHER_BED_ID
} from '../../../fixtures/cultivationLog/buildCultivationLogEntry';
import { buildLogNames } from '../../../fixtures/cultivationLog/buildLogNames';
import { RECORDED_NAMES } from '../../../fixtures/cultivationLog/recordedNames';

describe('the beds of a transplant with recorded names', () => {
  const fromDeletedBed = buildTransplantEntry({
    ...RECORDED_NAMES,
    bedName: 'Bancal sur',
    details: { fromBedId: LOG_DELETED_BED_ID, toBedId: LOG_OTHER_BED_ID }
  });
  const toDeletedBed = buildTransplantEntry({
    ...RECORDED_NAMES,
    originBedName: 'Bancal sur',
    bedId: LOG_DELETED_BED_ID,
    details: { fromBedId: LOG_OTHER_BED_ID, toBedId: LOG_DELETED_BED_ID }
  });
  const betweenAbsentBeds = buildTransplantEntry({
    ...RECORDED_NAMES,
    bedId: LOG_ABSENT_BED_ID,
    details: { fromBedId: LOG_DELETED_BED_ID, toBedId: LOG_ABSENT_BED_ID }
  });

  function bedRowsOf(
    entry: CultivationLogEntry,
    bedsStatus: LogNames['bedsStatus'] = LOG_GARDEN_STATUSES.success
  ) {
    return toLogEntryView(entry, buildLogNames({ bedsStatus })).details.map(
      (row) => [row.value, row.isBedDeleted]
    );
  }

  it.each([
    [
      'deleted origin without the location of the destination',
      fromDeletedBed,
      [
        ['Semillero', true],
        ['Bancal sur', false]
      ]
    ],
    [
      'deleted destination with its location',
      toDeletedBed,
      [
        ['Bancal sur', false],
        ['Bancal norte · Huerto de casa', true]
      ]
    ],
    [
      'deleted origin nobody recorded',
      { ...fromDeletedBed, originBedName: undefined },
      [
        ['bancal no disponible', false],
        ['Bancal sur', false]
      ]
    ]
  ])('names the %s', (_label, entry, rows) => {
    expect(bedRowsOf(entry)).toEqual(rows);
  });

  it.each([
    [LOG_GARDEN_STATUSES.loading, ['Cargando…', 'Cargando…']],
    [LOG_GARDEN_STATUSES.error, ['Semillero', 'Bancal norte · Huerto de casa']]
  ])('marks no bed while the beds are in %s', (bedsStatus, values) => {
    expect(bedRowsOf(betweenAbsentBeds, bedsStatus)).toEqual(
      values.map((value) => [value, false])
    );
  });
});
