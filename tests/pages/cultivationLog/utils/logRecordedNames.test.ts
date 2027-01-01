import { describe, expect, it } from 'vitest';

import {
  recordedSpeciesId,
  recordedSpeciesIds,
  recordedText
} from '../../../../src/pages/cultivationLog/utils/logRecordedNames';
import {
  buildBedHarvestEntry,
  buildCropHandoverEntry,
  buildHandoverEntry,
  buildHarvestEntry,
  buildWateringEntry,
  LOG_BEAN_ID,
  LOG_CROP_ID,
  LOG_RETIRED_CROP_ID,
  LOG_TOMATO_ID
} from '../../../fixtures/cultivationLog/buildCultivationLogEntry';
import { RECORDED_CROPS } from '../../../fixtures/cultivationLog/recordedNames';
import { UNKNOWN_SCOPE_ENTRY } from '../../../fixtures/cultivationLog/unknownValueEntries';

describe('recordedText', () => {
  it('removes the outer spaces', () => {
    expect(recordedText('  Bancal norte ')).toBe('Bancal norte');
  });

  it.each([
    ['missing', undefined],
    ['empty', ''],
    ['blank', '   ']
  ])('reads a %s text as absent', (_label, value) => {
    expect(recordedText(value)).toBeUndefined();
  });
});

describe('recordedSpeciesId', () => {
  it('finds the species of the crop of the entry among several', () => {
    const entry = buildHarvestEntry({
      plantInstanceId: LOG_RETIRED_CROP_ID,
      cropsSnapshot: RECORDED_CROPS.toReversed()
    });

    expect(recordedSpeciesId(entry)).toBe(LOG_TOMATO_ID);
  });

  it('finds the species of the first crop for a crop set', () => {
    const entry = buildHarvestEntry({
      scope: 'crops',
      cropsSnapshot: RECORDED_CROPS
    });

    expect(recordedSpeciesId(entry)).toBe(LOG_TOMATO_ID);
  });

  it.each([
    [
      'other crops only',
      buildHarvestEntry({
        plantInstanceId: LOG_CROP_ID,
        cropsSnapshot: RECORDED_CROPS
      })
    ],
    ['no crops', buildHarvestEntry({ plantInstanceId: LOG_RETIRED_CROP_ID })],
    [
      'the crops of a whole bed',
      buildBedHarvestEntry({ cropsSnapshot: RECORDED_CROPS })
    ],
    [
      'its crop under an unknown scope',
      {
        ...UNKNOWN_SCOPE_ENTRY,
        plantInstanceId: LOG_RETIRED_CROP_ID,
        cropsSnapshot: RECORDED_CROPS
      }
    ]
  ])('gives none for an entry that recorded %s', (_label, entry) => {
    expect(recordedSpeciesId(entry)).toBeUndefined();
  });
});

describe('recordedSpeciesIds', () => {
  it('gives each species of a bed that was handed over once', () => {
    const entry = buildHandoverEntry({
      cropsSnapshot: [
        ...RECORDED_CROPS,
        { plantInstanceId: LOG_CROP_ID, plantId: LOG_TOMATO_ID }
      ]
    });

    expect(recordedSpeciesIds(entry)).toEqual([LOG_TOMATO_ID, LOG_BEAN_ID]);
  });

  it('gives the species of a plant that was handed over', () => {
    expect(recordedSpeciesIds(buildCropHandoverEntry())).toEqual([
      LOG_TOMATO_ID
    ]);
  });

  it('gives none for other work on a whole bed', () => {
    const entry = buildWateringEntry({ cropsSnapshot: RECORDED_CROPS });

    expect(recordedSpeciesIds(entry)).toEqual([]);
  });
});
