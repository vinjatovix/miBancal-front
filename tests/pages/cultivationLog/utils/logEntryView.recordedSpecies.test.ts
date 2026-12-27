import { describe, expect, it } from 'vitest';

import { toLogEntryView } from '../../../../src/pages/cultivationLog/utils/logEntryView';
import {
  LOG_GARDEN_STATUSES,
  NAME_STATUSES
} from '../../../../src/pages/cultivationLog/utils/logGarden';
import type { LogNames } from '../../../../src/pages/cultivationLog/utils/logNames';
import {
  buildHarvestEntry,
  LOG_CROP_ID,
  LOG_RETIRED_CROP_ID,
  LOG_TOMATO_ID
} from '../../../fixtures/cultivationLog/buildCultivationLogEntry';
import { buildLogNames } from '../../../fixtures/cultivationLog/buildLogNames';
import { RECORDED_CROPS } from '../../../fixtures/cultivationLog/recordedNames';

const UNKNOWN_CROP_HARVEST = buildHarvestEntry({
  plantInstanceId: LOG_RETIRED_CROP_ID,
  cropsSnapshot: RECORDED_CROPS
});

const NO_PLANTS: LogNames['plantsById'] = new Map();

function subjectOf(
  names: Partial<LogNames> = {},
  entry = UNKNOWN_CROP_HARVEST
) {
  const { crop, species } = toLogEntryView(entry, buildLogNames(names));
  return { crop, species };
}

describe('the recorded species of an unknown crop', () => {
  it.each<[string, Partial<LogNames>]>([
    ['the beds are loaded', {}],
    [
      'the beds failed',
      {
        bedsStatus: LOG_GARDEN_STATUSES.error,
        bedsById: new Map(),
        cropsById: new Map()
      }
    ]
  ])('replaces the crop when %s', (_label, names) => {
    expect(subjectOf(names)).toEqual({
      crop: undefined,
      species: { status: NAME_STATUSES.found, value: 'Tomate' }
    });
  });

  it.each<[string, Partial<LogNames>]>([
    ['plants', { plantsById: NO_PLANTS, arePlantsLoading: true }],
    ['beds', { bedsStatus: LOG_GARDEN_STATUSES.loading }],
    ['history', { areCropsLoading: true }]
  ])('waits while the %s load', (_label, names) => {
    expect(subjectOf(names)).toEqual({
      crop: { status: NAME_STATUSES.loading },
      species: undefined
    });
  });

  it.each([
    [
      'was not recorded',
      {},
      buildHarvestEntry({ plantInstanceId: LOG_RETIRED_CROP_ID })
    ],
    [
      'was not recorded and the plants load',
      { arePlantsLoading: true },
      buildHarvestEntry({ plantInstanceId: LOG_RETIRED_CROP_ID })
    ],
    ['is not in the catalog', { plantsById: NO_PLANTS }, UNKNOWN_CROP_HARVEST]
  ])('leaves the crop unavailable when it %s', (_label, names, entry) => {
    expect(subjectOf(names, entry)).toEqual({
      crop: { status: NAME_STATUSES.unavailable },
      species: undefined
    });
  });

  it('gives way to a crop of the garden', () => {
    const entry = buildHarvestEntry({
      cropsSnapshot: [{ plantInstanceId: LOG_CROP_ID, plantId: LOG_TOMATO_ID }]
    });
    const { crop, species } = subjectOf({}, entry);

    expect(crop).toMatchObject({
      status: NAME_STATUSES.found,
      value: { id: LOG_CROP_ID, plantName: 'Tomate', variety: 'Cherry' }
    });
    expect(species).toBeUndefined();
  });
});
