import { describe, expect, it } from 'vitest';

import {
  buildCropSetSections,
  resolveCropSetPlants
} from '../../../../src/pages/cultivationLog/utils/cropSetGroups';
import type { LogCropGroup } from '../../../../src/pages/cultivationLog/utils/logGarden';
import type { CropHistoryEntry } from '../../../../src/types/PlantInstance/CropHistory';
import type { PlantInstanceResponse } from '../../../../src/types/PlantInstance/PlantInstance';
import {
  LOG_BED_ID,
  LOG_CROP_ID,
  LOG_RETIRED_CROP_ID,
  LOG_TOMATO_ID
} from '../../../fixtures/cultivationLog/buildCultivationLogEntry';
import {
  buildLogBed,
  buildLogCropInstance,
  buildLogIndex
} from '../../../fixtures/cultivationLog/buildLogGarden';
import { buildCropHistoryEntry } from '../../../fixtures/plantInstances/buildCropHistoryEntry';

function sectionsOn(
  date: string,
  plantInstances: PlantInstanceResponse[],
  kept: readonly CropHistoryEntry[] = []
) {
  const { activeGroups, retiredGroups } = buildLogIndex({
    beds: [buildLogBed({ plantInstances })],
    kept
  });
  return buildCropSetSections(activeGroups, retiredGroups, date, LOG_BED_ID);
}

function idsOf(groups: readonly LogCropGroup[]): string[][] {
  return groups.map((group) => group.crops.map((crop) => crop.id));
}

describe('crop sets of a bed on a day', () => {
  it.each([
    ['with a variety', 'Cherry'],
    ['without a variety', undefined]
  ])('keeps retired plants apart from an active crop %s', (_case, variety) => {
    const sections = sectionsOn(
      '2026-05-01',
      [buildLogCropInstance({ variety })],
      [buildCropHistoryEntry({ plantId: LOG_TOMATO_ID })]
    );

    expect(idsOf(sections.active)).toEqual([[LOG_CROP_ID]]);
    expect(idsOf(sections.retired)).toEqual([[LOG_RETIRED_CROP_ID]]);
  });

  it.each([
    ['a transplanted crop', { transplantedAt: '2026-05-10' }],
    ['a bought seedling', { boughtSeedling: { plantedAt: '2026-05-10' } }],
    ['a crop from another owner', { arrival: { arrivedAt: '2026-05-10' } }]
  ])('offers %s only from the day it entered the bed', (_case, entry) => {
    const crops = [buildLogCropInstance({ sownAt: '2026-04-01', ...entry })];

    expect(sectionsOn('2026-05-09', crops).all).toEqual([]);
    expect(idsOf(sectionsOn('2026-05-10', crops).all)).toEqual([[LOG_CROP_ID]]);
  });

  it('offers a retired crop only from the day it entered the bed', () => {
    const kept = [
      buildCropHistoryEntry({ sownAt: '2026-04-01', enteredAt: '2026-05-10' })
    ];

    expect(sectionsOn('2026-05-09', [], kept).all).toEqual([]);
    expect(idsOf(sectionsOn('2026-05-10', [], kept).retired)).toEqual([
      [LOG_RETIRED_CROP_ID]
    ]);
  });

  it('stops offering a crop on the day it moved to a bed out of sight', () => {
    const kept = [
      buildCropHistoryEntry({
        endReason: 'transplanted',
        endedAt: '2026-05-10',
        removedAt: undefined
      })
    ];

    expect(idsOf(sectionsOn('2026-05-09', [], kept).retired)).toEqual([
      [LOG_RETIRED_CROP_ID]
    ]);
    expect(sectionsOn('2026-05-10', [], kept).all).toEqual([]);
  });

  it('resolves only the plants of the chosen crop that stood there that day', () => {
    const { activeGroups, retiredGroups } = buildLogIndex({
      beds: [
        buildLogBed({
          plantInstances: [
            buildLogCropInstance(),
            buildLogCropInstance({
              id: 'crop-moved-in',
              transplantedAt: '2026-05-10'
            })
          ]
        })
      ],
      kept: [buildCropHistoryEntry({ plantId: LOG_TOMATO_ID })]
    });

    const plantIds = resolveCropSetPlants(
      activeGroups,
      retiredGroups,
      activeGroups[0].key,
      LOG_BED_ID,
      '2026-05-01'
    );

    expect(plantIds).toEqual([LOG_CROP_ID]);
  });
});
