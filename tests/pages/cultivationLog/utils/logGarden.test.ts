import { describe, expect, it } from 'vitest';

import { isCropInBedOnDate } from '../../../../src/pages/cultivationLog/utils/cropDateFilter';
import type { LogCropGroup } from '../../../../src/pages/cultivationLog/utils/logGarden';
import {
  LOG_BEAN_ID,
  LOG_BED_ID,
  LOG_CROP_ID,
  LOG_OTHER_BED_ID,
  LOG_RETIRED_CROP_ID,
  LOG_TOMATO_ID
} from '../../../fixtures/cultivationLog/buildCultivationLogEntry';
import {
  buildLogBed,
  buildLogCropInstance,
  buildLogIndex,
  buildOtherLogBed
} from '../../../fixtures/cultivationLog/buildLogGarden';
import { buildCropHistoryEntry } from '../../../fixtures/plantInstances/buildCropHistoryEntry';

function idsOf(groups: readonly LogCropGroup[]): string[][] {
  return groups.map((group) => group.crops.map((crop) => crop.id));
}

describe('buildLogGardenIndex', () => {
  it('does not retire a transplanted crop that is still active', () => {
    const { cropsById, retiredGroups } = buildLogIndex({
      kept: [
        buildCropHistoryEntry({
          plantInstanceId: LOG_CROP_ID,
          bedId: LOG_OTHER_BED_ID,
          endReason: 'transplanted',
          removedAt: undefined
        })
      ]
    });

    expect(cropsById.get(LOG_CROP_ID)).toMatchObject({
      bedId: LOG_BED_ID,
      isRetired: false,
      isOffered: true
    });
    expect(retiredGroups).toEqual([]);
  });

  it('retires and offers a crop that only has transplanted stays', () => {
    const { cropsById, retiredGroups } = buildLogIndex({
      kept: [
        buildCropHistoryEntry({
          endReason: 'transplanted',
          removedAt: undefined
        })
      ]
    });

    const crop = cropsById.get(LOG_RETIRED_CROP_ID);
    expect(crop).toMatchObject({ isRetired: true, isOffered: true });
    expect(crop).not.toHaveProperty('lastKnownDay', expect.any(String));
    expect(idsOf(retiredGroups)).toEqual([[LOG_RETIRED_CROP_ID]]);
  });

  it('names the discarded crops without offering them', () => {
    const { cropsById, retiredGroups, speciesByBed } = buildLogIndex({
      discarded: [buildCropHistoryEntry({ endReason: 'not_germinated' })]
    });

    expect(cropsById.get(LOG_RETIRED_CROP_ID)).toMatchObject({
      plantName: 'Judía',
      isRetired: true,
      isOffered: false
    });
    expect(retiredGroups).toEqual([]);
    expect(speciesByBed.get(LOG_BED_ID)).toEqual([LOG_TOMATO_ID]);
  });

  it('offers a retired crop without a stored reason', () => {
    const { retiredGroups } = buildLogIndex({
      kept: [
        buildCropHistoryEntry({ endReason: undefined, endedAt: undefined })
      ]
    });

    expect(idsOf(retiredGroups)).toEqual([[LOG_RETIRED_CROP_ID]]);
  });

  it.each(['harvested', 'dead'] as const)(
    'keeps an active crop with growth status %s among the active ones',
    (growthStatus) => {
      const { activeGroups } = buildLogIndex({
        beds: [
          buildLogBed({
            plantInstances: [buildLogCropInstance({ growthStatus })]
          })
        ]
      });

      expect(idsOf(activeGroups)).toEqual([[LOG_CROP_ID]]);
    }
  );

  it('groups equal crops of two beds apart, with different keys', () => {
    const { activeGroups } = buildLogIndex({
      beds: [
        buildOtherLogBed({
          plantInstances: [
            buildLogCropInstance({ id: 'south', bedId: LOG_OTHER_BED_ID })
          ]
        }),
        buildLogBed({
          plantInstances: [
            buildLogCropInstance({ id: 'north-1' }),
            buildLogCropInstance({ id: 'north-2' })
          ]
        })
      ]
    });

    expect(idsOf(activeGroups)).toEqual([['north-1', 'north-2'], ['south']]);
    expect(new Set(activeGroups.map((group) => group.key)).size).toBe(2);
  });

  it('includes shared beds, crops, options and species in the index', () => {
    const ownBed = buildLogBed({ id: 'own-bed', name: 'Mi bancal' });
    const sharedBed = buildLogBed({
      id: 'shared-bed',
      name: 'Bancal Ajeno',
      permission: 'editor' as const,
      plantInstances: [
        buildLogCropInstance({
          id: 'shared-crop',
          bedId: 'shared-bed',
          plantId: LOG_BEAN_ID
        })
      ]
    });

    const index = buildLogIndex({
      beds: [ownBed, sharedBed]
    });

    expect(index.bedsById.get('shared-bed')).toMatchObject({
      id: 'shared-bed',
      permission: 'editor'
    });
    expect(index.cropsById.get('shared-crop')).toMatchObject({
      id: 'shared-crop',
      bedId: 'shared-bed',
      plantId: LOG_BEAN_ID
    });
    expect(index.speciesByBed.get('shared-bed')).toContain(LOG_BEAN_ID);
  });

  it('leaves out removed crops and crops that came as plain ids', () => {
    const { activeGroups } = buildLogIndex({
      beds: [
        buildLogBed({
          plantInstances: [
            'plain-id',
            buildLogCropInstance({ instanceStatus: 'removed' })
          ]
        })
      ]
    });

    expect(activeGroups).toEqual([]);
  });

  it('takes the last known day from the end of the last stay', () => {
    const { cropsById } = buildLogIndex({
      kept: [
        buildCropHistoryEntry(),
        buildCropHistoryEntry({
          bedId: LOG_OTHER_BED_ID,
          enteredAt: '2026-02-01',
          endedAt: '2026-04-03',
          endReason: 'transplanted',
          removedAt: undefined
        })
      ]
    });

    expect(cropsById.get(LOG_RETIRED_CROP_ID)).toMatchObject({
      bedId: LOG_BED_ID,
      lastKnownDay: '2026-07-10'
    });
  });

  it.each([
    ['2026-05-10', true],
    ['2026-05-12', true],
    ['2026-05-13', false]
  ])(
    'places a crop handed over on 12 May in its bed on %s: %s',
    (day, expected) => {
      const { cropsById, retiredGroups } = buildLogIndex({
        kept: [
          buildCropHistoryEntry({
            endedAt: '2026-05-12',
            removedAt: '2026-05-12T18:00:00.000Z',
            endReason: 'handed_over',
            growthStatus: 'growing'
          })
        ]
      });

      expect(idsOf(retiredGroups)).toEqual([[LOG_RETIRED_CROP_ID]]);
      expect(
        isCropInBedOnDate(cropsById.get(LOG_RETIRED_CROP_ID), day, LOG_BED_ID)
      ).toBe(expected);
    }
  );

  it('falls back to the latest day on Earth when the end day is missing', () => {
    const { cropsById } = buildLogIndex({
      kept: [
        buildCropHistoryEntry({
          endedAt: undefined,
          removedAt: '2026-07-10T18:00:00.000Z'
        })
      ]
    });

    expect(cropsById.get(LOG_RETIRED_CROP_ID)?.lastKnownDay).toBe('2026-07-11');
  });

  it('places a transplanted crop in the bed it entered last', () => {
    const stays = [
      { bedId: LOG_BED_ID, enteredAt: '2026-02-01', endedAt: '2026-03-01' },
      {
        bedId: LOG_OTHER_BED_ID,
        enteredAt: '2026-03-01',
        endedAt: '2026-04-01'
      }
    ].map((stay) =>
      buildCropHistoryEntry({
        ...stay,
        endReason: 'transplanted',
        removedAt: undefined
      })
    );

    const { cropsById } = buildLogIndex({ kept: stays });

    expect(cropsById.get(LOG_RETIRED_CROP_ID)?.bedId).toBe(LOG_OTHER_BED_ID);
  });

  it('lists the species that are or were in each bed', () => {
    const { speciesByBed } = buildLogIndex({
      kept: [
        buildCropHistoryEntry(),
        buildCropHistoryEntry({
          plantInstanceId: LOG_CROP_ID,
          plantId: LOG_TOMATO_ID,
          bedId: LOG_OTHER_BED_ID,
          endReason: 'transplanted',
          removedAt: undefined
        })
      ]
    });

    expect(speciesByBed.get(LOG_BED_ID)).toEqual([LOG_TOMATO_ID, LOG_BEAN_ID]);
    expect(speciesByBed.get(LOG_OTHER_BED_ID)).toEqual([LOG_TOMATO_ID]);
  });

  it('gives a retired crop no variety', () => {
    const { cropsById } = buildLogIndex({ kept: [buildCropHistoryEntry()] });

    const crop = cropsById.get(LOG_RETIRED_CROP_ID);
    expect(crop?.plantName).toBe('Judía');
    expect(crop?.variety).toBeUndefined();
  });

  it('leaves deleted beds and their crops out', () => {
    const { beds, cropsById } = buildLogIndex({
      beds: [buildLogBed({ deleted: true })]
    });

    expect(beds).toEqual([]);
    expect(cropsById.size).toBe(0);
  });
});
