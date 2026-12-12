import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ResolvedBed } from '../../../../../src/components/beds/layout/utils/layoutTypes';
import { useLocationCropAssociations } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useLocationCropAssociations';
import {
  getPlantRelations,
  getPlantRelationsForPlants
} from '../../../../../src/services/plantRelations.service';
import { getPlantsByIds } from '../../../../../src/services/plants.service';
import { ApiError } from '../../../../../src/shared/errors/ApiError';
import { plantRelationKeys } from '../../../../../src/shared/reactQuery/plantRelationKeys';
import type {
  CropGrowthStatusView,
  CropPlacementItem
} from '../../../../../src/types/PlantInstance/plantPlacementTypes';
import type { PlantRelation } from '../../../../../src/types/Plants/PlantRelation';
import {
  buildBatchPlantRelation,
  buildPlantRelation
} from '../../../../fixtures/plantRelations/buildPlantRelation';
import { buildPlantLayoutInfo } from '../../../../fixtures/plants/buildPlantLayoutInfo';
import { createTestQueryClient } from '../../../../test-utils/createTestQueryClient';

vi.mock('../../../../../src/services/plantRelations.service', () => ({
  getPlantRelations: vi.fn(),
  getPlantRelationsForPlants: vi.fn()
}));

vi.mock('../../../../../src/services/plants.service', () => ({
  getPlantsByIds: vi.fn()
}));

const mockedGetPlantRelations = vi.mocked(getPlantRelations);
const mockedGetRelationsForPlants = vi.mocked(getPlantRelationsForPlants);
const mockedGetPlantsByIds = vi.mocked(getPlantsByIds);

const PLANT_TAXONOMY: Readonly<
  Record<string, { genus: string; familyId: string }>
> = {
  'plant-tomato': { genus: 'Solanum', familyId: 'solanaceae' },
  'plant-basil': { genus: 'Ocimum', familyId: 'lamiaceae' }
};

function servePlantsAndRelations(relations: readonly PlantRelation[]): void {
  mockedGetPlantsByIds.mockImplementation((ids) =>
    Promise.resolve(
      new Map(
        ids.map((id) => [
          id,
          buildPlantLayoutInfo({
            id,
            genus: PLANT_TAXONOMY[id]?.genus ?? null,
            family: PLANT_TAXONOMY[id]?.familyId ?? 'other-family'
          })
        ])
      )
    )
  );
  mockedGetRelationsForPlants.mockResolvedValue(relations);
}

function createMockCrop(
  id: string,
  bedId: string,
  plantId: string,
  x: number,
  y: number,
  commonName = 'Planta'
): CropPlacementItem {
  return {
    id,
    bedId,
    plantId,
    commonName,
    position: { x, y },
    vitalRadius: 20,
    growthStatus: 'planted',
    version: 1
  };
}

describe('useLocationCropAssociations', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('transforms crop coordinates to global location space and detects cross-bed associations', async () => {
    const relation = buildPlantRelation({
      sourcePlantId: 'plant-tomato',
      targetPlantId: 'plant-basil',
      type: 'beneficial',
      proximity: { minDistanceCm: 0, maxDistanceCm: 80 }
    });

    servePlantsAndRelations([relation]);

    const bedA: ResolvedBed = {
      id: 'bed-a',
      name: 'Bancal A',
      width: 120,
      height: 240,
      shape: { kind: 'rectangle' },
      position: { x: 100, y: 100 },
      rotation: 0
    };

    const bedB: ResolvedBed = {
      id: 'bed-b',
      name: 'Bancal B',
      width: 120,
      height: 240,
      shape: { kind: 'rectangle' },
      position: { x: 260, y: 100 },
      rotation: 0
    };

    const tomatoInBedA = createMockCrop(
      'crop-tomato',
      'bed-a',
      'plant-tomato',
      110,
      50,
      'Tomate'
    );
    const basilInBedB = createMockCrop(
      'crop-basil',
      'bed-b',
      'plant-basil',
      10,
      50,
      'Albahaca'
    );

    const cropsByBed = new Map<string, readonly CropPlacementItem[]>([
      ['bed-a', [tomatoInBedA]],
      ['bed-b', [basilInBedB]]
    ]);

    const queryClient = createTestQueryClient();
    const { result } = renderHook(
      () => useLocationCropAssociations([bedA, bedB], cropsByBed),
      {
        wrapper: ({ children }: { children: React.ReactNode }) =>
          React.createElement(
            QueryClientProvider,
            { client: queryClient },
            children
          )
      }
    );

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.links).toHaveLength(1);
    const link = result.current.links[0];
    expect(link.scope).toBe('cross_bed');
    expect(link.cropA.x).toBe(210);
    expect(link.cropB.x).toBe(270);
    expect(link.distanceCm).toBe(60);
  });

  it('handles beds with no placed crops gracefully', async () => {
    servePlantsAndRelations([]);

    const emptyBed: ResolvedBed = {
      id: 'bed-empty',
      name: 'Bancal Vacío',
      width: 100,
      height: 200,
      shape: { kind: 'rectangle' },
      position: { x: 0, y: 0 },
      rotation: 0
    };

    const queryClient = createTestQueryClient();
    const { result } = renderHook(
      () => useLocationCropAssociations([emptyBed], new Map()),
      {
        wrapper: ({ children }: { children: React.ReactNode }) =>
          React.createElement(
            QueryClientProvider,
            { client: queryClient },
            children
          )
      }
    );

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.links).toHaveLength(0);
  });

  const bedA: ResolvedBed = {
    id: 'bed-a',
    name: 'Bancal A',
    width: 120,
    height: 240,
    shape: { kind: 'rectangle' },
    position: { x: 0, y: 0 },
    rotation: 0
  };

  function tomatoAndBasil(): ReadonlyMap<string, readonly CropPlacementItem[]> {
    return new Map([
      [
        'bed-a',
        [
          {
            ...createMockCrop('crop-tomato', 'bed-a', 'plant-tomato', 20, 50),
            ...PLANT_TAXONOMY['plant-tomato']
          },
          {
            ...createMockCrop('crop-basil', 'bed-a', 'plant-basil', 60, 50),
            ...PLANT_TAXONOMY['plant-basil']
          }
        ]
      ]
    ]);
  }

  function renderAssociations(
    cropsByBed: ReadonlyMap<string, readonly CropPlacementItem[]>,
    queryClient = createTestQueryClient()
  ) {
    return renderHook(() => useLocationCropAssociations([bedA], cropsByBed), {
      wrapper: ({ children }: { children: React.ReactNode }) =>
        React.createElement(
          QueryClientProvider,
          { client: queryClient },
          children
        )
    });
  }

  it.each<
    [
      string,
      PlantRelation['source'],
      PlantRelation['target'],
      PlantRelation['type']
    ]
  >([
    [
      'plant',
      { scope: 'plant', value: 'plant-tomato' },
      { scope: 'plant', value: 'plant-basil' },
      'beneficial'
    ],
    [
      'genus',
      { scope: 'genus', value: 'Solanum' },
      { scope: 'genus', value: 'Ocimum' },
      'detrimental'
    ],
    [
      'family',
      { scope: 'family', value: 'solanaceae' },
      { scope: 'family', value: 'lamiaceae' },
      'beneficial'
    ],
    [
      'all',
      { scope: 'plant', value: 'plant-basil' },
      { scope: 'all' },
      'detrimental'
    ]
  ])(
    'links the crops through a %s relation read in one batch',
    async (_scope, source, target, type) => {
      servePlantsAndRelations([
        buildBatchPlantRelation({
          source,
          target,
          type,
          proximity: { minDistanceCm: 0, maxDistanceCm: 100 }
        })
      ]);

      const { result } = renderAssociations(tomatoAndBasil());

      await waitFor(() => expect(result.current.links).toHaveLength(1));
      const link = result.current.links[0];
      expect([link.cropA.plantId, link.cropB.plantId].toSorted()).toEqual([
        'plant-basil',
        'plant-tomato'
      ]);
      expect(link.visualPolarity).toBe(type);
      expect(mockedGetPlantsByIds).toHaveBeenCalledTimes(1);
      expect(mockedGetPlantsByIds).toHaveBeenCalledWith([
        'plant-basil',
        'plant-tomato'
      ]);
      expect(mockedGetRelationsForPlants).toHaveBeenCalledTimes(1);
      expect(mockedGetRelationsForPlants).toHaveBeenCalledWith([
        'plant-basil',
        'plant-tomato'
      ]);
      expect(mockedGetPlantRelations).not.toHaveBeenCalled();
    }
  );

  it('exposes the relations error and retries it', async () => {
    const failure = new ApiError('Server error', 500);
    servePlantsAndRelations([
      buildBatchPlantRelation({
        source: { scope: 'plant', value: 'plant-tomato' },
        target: { scope: 'plant', value: 'plant-basil' },
        proximity: { minDistanceCm: 0, maxDistanceCm: 100 }
      })
    ]);
    mockedGetRelationsForPlants.mockRejectedValueOnce(failure);

    const { result } = renderAssociations(tomatoAndBasil());

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error).toBe(failure);
    expect(result.current.links).toEqual([]);

    act(() => result.current.retry());

    await waitFor(() => expect(result.current.links).toHaveLength(1));
    expect(result.current.isError).toBe(false);
    expect(result.current.isLoading).toBe(false);
  });

  it.each<[string, PlantRelation['source'], PlantRelation['target']]>([
    [
      'genus',
      { scope: 'genus', value: 'Solanum' },
      { scope: 'plant', value: 'plant-basil' }
    ],
    [
      'family',
      { scope: 'family', value: 'solanaceae' },
      { scope: 'plant', value: 'plant-basil' }
    ]
  ])(
    'links a draft crop without taxonomy through a %s relation using the catalog',
    async (_scope, source, target) => {
      servePlantsAndRelations([
        buildBatchPlantRelation({
          source,
          target,
          proximity: { minDistanceCm: 0, maxDistanceCm: 100 }
        })
      ]);
      const draftTomato = createMockCrop(
        'draft-tomato',
        'bed-a',
        'plant-tomato',
        20,
        50
      );
      const serverBasil = {
        ...createMockCrop('crop-basil', 'bed-a', 'plant-basil', 60, 50),
        ...PLANT_TAXONOMY['plant-basil']
      };

      const { result } = renderAssociations(
        new Map([['bed-a', [draftTomato, serverBasil]]])
      );

      await waitFor(() => expect(result.current.links).toHaveLength(1));
      expect(mockedGetPlantsByIds).toHaveBeenCalledTimes(1);
      expect(mockedGetRelationsForPlants).toHaveBeenCalledTimes(1);
    }
  );

  it('reads the plants of server, draft and brush preview crops in one batch', async () => {
    servePlantsAndRelations([]);
    const cropsByBed = new Map([
      [
        'bed-a',
        [
          createMockCrop('server', 'bed-a', 'plant-tomato', 20, 50),
          createMockCrop('draft', 'bed-a', 'plant-basil', 60, 50),
          createMockCrop('preview', 'bed-a', 'plant-onion', 90, 50)
        ]
      ]
    ]);

    const { result } = renderAssociations(cropsByBed);

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(mockedGetPlantsByIds).toHaveBeenCalledWith([
      'plant-basil',
      'plant-onion',
      'plant-tomato'
    ]);
    expect(mockedGetRelationsForPlants).toHaveBeenCalledWith([
      'plant-basil',
      'plant-onion',
      'plant-tomato'
    ]);
  });

  function tomatoAndBasilWithTomatoStatus(
    growthStatus: CropGrowthStatusView
  ): ReadonlyMap<string, readonly CropPlacementItem[]> {
    const [tomato, basil] = tomatoAndBasil().get('bed-a') ?? [];
    return new Map([['bed-a', [{ ...tomato, growthStatus }, basil]]]);
  }

  it.each<CropGrowthStatusView>(['harvested', 'dead', 'unknown'])(
    'leaves a %s crop out of every link within association reach',
    async (growthStatus) => {
      servePlantsAndRelations([
        buildBatchPlantRelation({
          source: { scope: 'plant', value: 'plant-tomato' },
          target: { scope: 'plant', value: 'plant-basil' },
          proximity: { minDistanceCm: 0, maxDistanceCm: 100 }
        })
      ]);

      const { result } = renderAssociations(
        tomatoAndBasilWithTomatoStatus(growthStatus)
      );

      await waitFor(() => expect(result.current.isLoading).toBe(false));
      expect(result.current.relationIndex.relationsBySpeciesPair.size).toBe(1);
      expect(result.current.links).toEqual([]);
      expect(mockedGetPlantsByIds).toHaveBeenCalledWith([
        'plant-basil',
        'plant-tomato'
      ]);
      expect(mockedGetRelationsForPlants).toHaveBeenCalledWith([
        'plant-basil',
        'plant-tomato'
      ]);
    }
  );

  it.each<CropGrowthStatusView>(['seeded', 'planted', 'growing'])(
    'links a %s crop with its related neighbour',
    async (growthStatus) => {
      servePlantsAndRelations([
        buildBatchPlantRelation({
          source: { scope: 'plant', value: 'plant-tomato' },
          target: { scope: 'plant', value: 'plant-basil' },
          proximity: { minDistanceCm: 0, maxDistanceCm: 100 }
        })
      ]);

      const { result } = renderAssociations(
        tomatoAndBasilWithTomatoStatus(growthStatus)
      );

      await waitFor(() => expect(result.current.links).toHaveLength(1));
    }
  );

  it('ignores and keeps the relations cached by the plant sheet', async () => {
    const batchRelation = buildBatchPlantRelation({
      source: { scope: 'plant', value: 'plant-tomato' },
      target: { scope: 'plant', value: 'plant-basil' },
      proximity: { minDistanceCm: 0, maxDistanceCm: 100 }
    });
    servePlantsAndRelations([batchRelation]);
    const sheetRelations = [
      {
        ...buildPlantRelation({
          sourcePlantId: 'plant-tomato',
          targetPlantId: 'plant-basil'
        }),
        appliesVia: 'plant',
        role: 'source'
      }
    ];
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false, gcTime: Infinity } }
    });
    queryClient.setQueryData(
      plantRelationKeys.byPlant('plant-tomato'),
      sheetRelations
    );

    const { result } = renderAssociations(tomatoAndBasil(), queryClient);

    await waitFor(() => expect(result.current.links).toHaveLength(1));
    expect(mockedGetRelationsForPlants).toHaveBeenCalledWith([
      'plant-basil',
      'plant-tomato'
    ]);
    expect(mockedGetPlantRelations).not.toHaveBeenCalled();
    expect(
      queryClient.getQueryData(plantRelationKeys.byPlant('plant-tomato'))
    ).toBe(sheetRelations);
    expect(
      queryClient.getQueryState(plantRelationKeys.byPlant('plant-tomato'))
        ?.isInvalidated
    ).toBe(false);
  });
});
