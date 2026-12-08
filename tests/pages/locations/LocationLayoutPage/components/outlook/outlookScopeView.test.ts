import { describe, expect, it } from 'vitest';

import {
  collectBedsWithCrops,
  collectOutlookPlantIds,
  filterThreatGroups,
  resolveCropsScopeState,
  toPlantLookup,
  type CropsScopeState
} from '../../../../../../src/pages/locations/LocationLayoutPage/components/outlook/outlookScopeView';
import type { OutlookScope } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/useOutlookFilters';
import type { AnomalyOutlook } from '../../../../../../src/types/Location/AnomalyOutlook';
import {
  buildAnomalyOutlook,
  buildEmergenceWindow,
  buildEmergenceWindowView,
  buildOutlookCrop,
  buildUnavailableAnomalyOutlook,
  buildWeatherRiskEntry
} from '../../../../../fixtures/locations/buildAnomalyOutlook';
import { buildPlantLayoutInfo } from '../../../../../fixtures/plants/buildPlantLayoutInfo';

const IN_BED_A = buildEmergenceWindowView({
  slug: 'pulgon',
  affectedCrops: [buildOutlookCrop({ bedId: 'bed-a' })]
});
const IN_BED_B = buildEmergenceWindowView({
  slug: 'trips',
  affectedCrops: [buildOutlookCrop({ bedId: 'bed-b' })]
});
const WITHOUT_CROPS = buildEmergenceWindowView({
  slug: 'chinche',
  affectedCrops: []
});
const GROUPS = {
  prominent: [IN_BED_A],
  quiet: [IN_BED_B],
  unrated: [WITHOUT_CROPS],
  total: 3
};

describe('filterThreatGroups', () => {
  it.each<[OutlookScope, string | null, object]>([
    [
      'all',
      'bed-a',
      {
        prominent: [IN_BED_A],
        quiet: [IN_BED_B],
        unrated: [WITHOUT_CROPS],
        total: 3
      }
    ],
    [
      'crops',
      null,
      { prominent: [IN_BED_A], quiet: [IN_BED_B], unrated: [], total: 2 }
    ],
    [
      'crops',
      'bed-b',
      { prominent: [], quiet: [IN_BED_B], unrated: [], total: 1 }
    ]
  ])(
    'keeps the entries of scope %s and bed %s with their total',
    (scope, bedId, expected) => {
      const result = filterThreatGroups(GROUPS, scope, bedId);

      expect(result).toEqual(expected);
    }
  );
});

describe('collectOutlookPlantIds', () => {
  it('lists each plant of the threatened and uncatalogued crops once', () => {
    const outlook = buildAnomalyOutlook({
      emergenceWindows: [
        buildEmergenceWindow({
          affectedCrops: [buildOutlookCrop({ plantId: 'plant-1' })]
        })
      ],
      weatherRisks: [
        buildWeatherRiskEntry({
          affectedCrops: [
            buildOutlookCrop({ plantId: 'plant-2' }),
            buildOutlookCrop({ plantId: 'plant-1' })
          ]
        })
      ],
      cropsWithoutAnomalyList: [buildOutlookCrop({ plantId: 'plant-3' })]
    });

    const result = collectOutlookPlantIds(outlook);

    expect(result).toEqual(['plant-1', 'plant-2', 'plant-3']);
  });

  it.each<[string, AnomalyOutlook | undefined]>([
    ['not loaded', undefined],
    ['unavailable', buildUnavailableAnomalyOutlook()]
  ])('lists no plants when the outlook is %s', (_state, outlook) => {
    const result = collectOutlookPlantIds(outlook);

    expect(result).toEqual([]);
  });
});

describe('toPlantLookup', () => {
  it('names each loaded plant by its primary name and skips the missing ones', () => {
    const catalog = new Map([
      [
        'plant-1',
        buildPlantLayoutInfo({ id: 'plant-1', primaryName: 'Lechuga' })
      ],
      ['plant-2', null]
    ]);

    const result = toPlantLookup(catalog);

    expect(result).toEqual(new Map([['plant-1', { name: 'Lechuga' }]]));
  });
});

describe('collectBedsWithCrops', () => {
  it('joins the beds of the outlook crops and the layout beds that have crops', () => {
    const outlook = buildAnomalyOutlook({
      emergenceWindows: [
        buildEmergenceWindow({
          affectedCrops: [buildOutlookCrop({ bedId: 'bed-a' })]
        })
      ],
      cropsWithoutAnomalyList: [buildOutlookCrop({ bedId: 'bed-b' })]
    });
    const layoutBeds = [
      { id: 'bed-c', crops: [{}] },
      { id: 'bed-d', crops: [] },
      { id: 'bed-e' }
    ];

    const result = collectBedsWithCrops(outlook, layoutBeds);

    expect(result).toEqual(new Set(['bed-a', 'bed-b', 'bed-c']));
  });
});

describe('resolveCropsScopeState', () => {
  it.each<[readonly string[], string | null, number, CropsScopeState]>([
    [[], null, 3, 'noLivingCropsInLocation'],
    [['bed-a'], 'bed-b', 3, 'noLivingCropsInBed'],
    [['bed-a'], 'bed-a', 0, 'noThreatsInScope'],
    [['bed-a'], null, 0, 'noThreatsInScope'],
    [['bed-a'], null, 2, 'threats']
  ])(
    'with crops in %j, bed %s and %i threats shows %s',
    (bedIds, bedId, threatCount, expected) => {
      const result = resolveCropsScopeState({
        bedsWithCrops: new Set(bedIds),
        bedId,
        threatCount
      });

      expect(result).toBe(expected);
    }
  );
});
