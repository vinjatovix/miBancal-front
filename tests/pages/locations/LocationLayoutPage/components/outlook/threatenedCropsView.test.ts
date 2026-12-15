import { describe, expect, it } from 'vitest';

import '../../../../../../src/i18n/messages/anomalyOutlook';
import {
  buildCropsWithoutAnomalyView,
  type CropWarningView,
  describeCropWarning,
  distinctWarnings,
  filterEntriesByScopeAndBed,
  groupCropsByBed
} from '../../../../../../src/pages/locations/LocationLayoutPage/components/outlook/threatenedCropsView';
import type { LocationBedInfo } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/useLocationBedsLookup';
import type { OutlookScope } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/useOutlookFilters';
import type { OutlookCrop } from '../../../../../../src/types/Location/AnomalyOutlook';
import {
  buildEmergenceWindowView,
  buildOutlookCrop,
  unknownValue
} from '../../../../../fixtures/locations/buildAnomalyOutlook';

const BEDS_LOOKUP: ReadonlyMap<string, LocationBedInfo> = new Map([
  ['bed-b', { id: 'bed-b', name: 'Bancal Zanahorias', environment: 'outdoor' }],
  [
    'bed-a',
    { id: 'bed-a', name: 'Acelgas y Lechugas', environment: 'outdoor' }
  ],
  [
    'bed-invernadero',
    {
      id: 'bed-invernadero',
      name: 'Invernadero Tomates',
      environment: 'greenhouse'
    }
  ],
  [
    'bed-indoor',
    { id: 'bed-indoor', name: 'Semillero Interior', environment: 'indoor' }
  ]
]);

const PLANTS_LOOKUP: ReadonlyMap<string, { readonly name: string }> = new Map([
  ['plant-tomate', { name: 'Tomate Marmande' }],
  ['plant-zanahoria', { name: 'Zanahoria Nantesa' }]
]);

describe('describeCropWarning', () => {
  it('normalizes greenhouse warning with badge label and agronomic description', () => {
    const warning = describeCropWarning('greenhouse');

    expect(warning).toEqual<CropWarningView>({
      code: 'greenhouse',
      label: 'Invernadero',
      description:
        'En invernadero: el clima exterior puede subestimar las condiciones reales de temperatura y humedad.'
    });
  });

  it.each([['unknown_code'], ['custom_warning'], ['']])(
    'ignores the unknown warning "%s"',
    (rawCode) => {
      const warning = describeCropWarning(rawCode);

      expect(warning).toBeNull();
    }
  );
});

describe('distinctWarnings', () => {
  it('lists once a warning shared by several plants of a bed', () => {
    const greenhouse = describeCropWarning('greenhouse');
    const crops = groupCropsByBed(
      [
        buildOutlookCrop({
          plantInstanceId: 'inst-1',
          bedId: 'bed-invernadero',
          plantId: 'plant-tomate',
          warnings: ['greenhouse']
        }),
        buildOutlookCrop({
          plantInstanceId: 'inst-2',
          bedId: 'bed-invernadero',
          plantId: 'plant-zanahoria',
          warnings: ['greenhouse']
        }),
        buildOutlookCrop({
          plantInstanceId: 'inst-3',
          bedId: 'bed-invernadero',
          plantId: 'plant-lechuga',
          warnings: []
        })
      ],
      BEDS_LOOKUP,
      PLANTS_LOOKUP
    )[0].crops;

    const result = distinctWarnings(crops);

    expect(result).toEqual([greenhouse]);
  });
});

describe('groupCropsByBed', () => {
  it('groups crops by bed sorted alphabetically by bed name', () => {
    const crops: readonly OutlookCrop[] = [
      'bed-b',
      'bed-indoor',
      'bed-a',
      'bed-invernadero'
    ].map((bedId) => buildOutlookCrop({ plantInstanceId: bedId, bedId }));

    const groups = groupCropsByBed(crops, BEDS_LOOKUP, PLANTS_LOOKUP);

    expect(groups.map((group) => group.bedName)).toEqual([
      'Acelgas y Lechugas',
      'Bancal Zanahorias',
      'Invernadero Tomates',
      'Semillero Interior'
    ]);
  });

  it('falls back to bedId when bed is absent from lookup', () => {
    const crops: readonly OutlookCrop[] = [
      buildOutlookCrop({
        bedId: 'bed-unknown',
        plantId: 'plant-tomate'
      })
    ];

    const groups = groupCropsByBed(crops, new Map(), PLANTS_LOOKUP);

    expect(groups[0]?.bedName).toBe('bed-unknown');
  });

  it('filters crops to selected bedId when filterBedId is provided', () => {
    const crops: readonly OutlookCrop[] = [
      buildOutlookCrop({ bedId: 'bed-a' }),
      buildOutlookCrop({ bedId: 'bed-b' })
    ];

    const groups = groupCropsByBed(crops, BEDS_LOOKUP, PLANTS_LOOKUP, 'bed-b');

    expect(groups).toHaveLength(1);
    expect(groups[0]?.bedId).toBe('bed-b');
  });

  it('lists each plant of a bed once with the number of its crops', () => {
    const crops: readonly OutlookCrop[] = [
      ...['inst-1', 'inst-2', 'inst-3'].map((plantInstanceId) =>
        buildOutlookCrop({
          plantInstanceId,
          bedId: 'bed-a',
          plantId: 'plant-zanahoria',
          plantSlug: 'zanahoria'
        })
      ),
      buildOutlookCrop({
        plantInstanceId: 'inst-4',
        bedId: 'bed-a',
        plantId: 'plant-tomate',
        plantSlug: 'tomate'
      })
    ];

    const groups = groupCropsByBed(crops, BEDS_LOOKUP, PLANTS_LOOKUP);

    expect(
      groups[0]?.crops.map((crop) => [crop.plantName, crop.count])
    ).toEqual([
      ['Tomate Marmande', 1],
      ['Zanahoria Nantesa', 3]
    ]);
  });

  it('keeps the warning of a plant when only some of its crops carry it', () => {
    const crops: readonly OutlookCrop[] = [
      buildOutlookCrop({
        plantInstanceId: 'inst-1',
        bedId: 'bed-invernadero',
        plantId: 'plant-tomate',
        warnings: []
      }),
      buildOutlookCrop({
        plantInstanceId: 'inst-2',
        bedId: 'bed-invernadero',
        plantId: 'plant-tomate',
        warnings: ['greenhouse']
      })
    ];

    const groups = groupCropsByBed(crops, BEDS_LOOKUP, PLANTS_LOOKUP);

    expect(groups[0]?.crops[0]?.warnings).toEqual([
      describeCropWarning('greenhouse')
    ]);
  });

  it('leaves out the warnings the app does not know yet', () => {
    const crops: readonly OutlookCrop[] = [
      buildOutlookCrop({
        bedId: 'bed-a',
        warnings: [unknownValue('frost_pocket')]
      })
    ];

    const groups = groupCropsByBed(crops, BEDS_LOOKUP, PLANTS_LOOKUP);

    expect(groups[0]?.crops[0]?.warnings).toEqual([]);
  });
});

describe('filterEntriesByScopeAndBed', () => {
  const IN_BED_A = buildEmergenceWindowView({
    slug: 'pulgon',
    affectedCrops: [buildOutlookCrop({ bedId: 'bed-a' })]
  });
  const IN_BED_B = buildEmergenceWindowView({
    slug: 'oruga',
    affectedCrops: [buildOutlookCrop({ bedId: 'bed-b' })]
  });
  const WITHOUT_CROPS = buildEmergenceWindowView({
    slug: 'chinche',
    affectedCrops: []
  });
  const ENTRIES = [IN_BED_A, IN_BED_B, WITHOUT_CROPS];

  it.each<[OutlookScope, string | null, readonly unknown[]]>([
    ['all', 'bed-a', ENTRIES],
    ['crops', null, [IN_BED_A, IN_BED_B]],
    ['crops', 'bed-a', [IN_BED_A]]
  ])(
    'with scope %s and bed %s keeps the entries that threaten those crops',
    (scope, bedId, expected) => {
      const result = filterEntriesByScopeAndBed(ENTRIES, scope, bedId);

      expect(result).toEqual(expected);
    }
  );
});

describe('buildCropsWithoutAnomalyView', () => {
  it('returns null when crops array is empty', () => {
    const result = buildCropsWithoutAnomalyView([], BEDS_LOOKUP, PLANTS_LOOKUP);

    expect(result).toBeNull();
  });

  it('maps crops into grouped beds and total count', () => {
    const crops = [
      buildOutlookCrop({
        plantInstanceId: 'inst-1',
        bedId: 'bed-a',
        plantId: 'plant-tomate'
      }),
      buildOutlookCrop({
        plantInstanceId: 'inst-2',
        bedId: 'bed-b',
        plantId: 'plant-zanahoria'
      })
    ];

    const result = buildCropsWithoutAnomalyView(
      crops,
      BEDS_LOOKUP,
      PLANTS_LOOKUP
    );

    expect(result).not.toBeNull();
    expect(result?.totalCrops).toBe(2);
    expect(result?.groups).toHaveLength(2);
  });

  it('filters crops by bedId and returns null if no crops match', () => {
    const crops = [
      buildOutlookCrop({
        plantInstanceId: 'inst-1',
        bedId: 'bed-a'
      })
    ];

    const result = buildCropsWithoutAnomalyView(
      crops,
      BEDS_LOOKUP,
      PLANTS_LOOKUP,
      'bed-b'
    );

    expect(result).toBeNull();
  });

  it('counts every crop in the total while listing each plant once', () => {
    const crops: readonly OutlookCrop[] = ['inst-1', 'inst-2', 'inst-3'].map(
      (plantInstanceId) =>
        buildOutlookCrop({
          plantInstanceId,
          bedId: 'bed-a',
          plantId: 'plant-tomate'
        })
    );

    const result = buildCropsWithoutAnomalyView(
      crops,
      BEDS_LOOKUP,
      PLANTS_LOOKUP
    );

    expect(result).toMatchObject({
      totalCrops: 3,
      groups: [{ crops: [{ plantName: 'Tomate Marmande', count: 3 }] }]
    });
  });
});
