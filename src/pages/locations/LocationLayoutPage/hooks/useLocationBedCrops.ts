import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import type { ResolvedBed } from '../../../../components/beds/layout/utils/layoutTypes';
import {
  resolveCrop,
  resolveUnplacedCrop,
  type CropSource
} from '../../../../components/beds/visualizer/utils/resolveCrop';
import { getAllPlantInstancesByBeds } from '../../../../services/plantInstances.service';
import { useAuth } from '../../../../shared/auth/useAuth';
import { plantInstanceKeys } from '../../../../shared/reactQuery/plantInstanceKeys';
import { LOCATION_QUERY_DEFAULTS } from '../../../../shared/reactQuery/queryDefaults';
import { cropEnteredAt } from '../../../../shared/utils/cropEnteredAt';
import { sortedUniqueIds } from '../../../../shared/utils/sortedUniqueIds';
import type {
  LayoutCrop,
  PlacedBedSummary
} from '../../../../types/Location/LocationLayout';
import type { PlantInstanceResponse } from '../../../../types/PlantInstance/PlantInstance';
import type {
  CropPlacementItem,
  UnplacedCrop
} from '../../../../types/PlantInstance/plantPlacementTypes';
import type { PlantLayoutInfo } from '../../../../types/Plants/PlantLayoutInfo';
import { useLayoutPlantCatalog } from './useLayoutPlantCatalog';

export interface LocationBedCropsResult {
  readonly cropsByBed: ReadonlyMap<string, readonly CropPlacementItem[]>;
  readonly unplacedByBed: ReadonlyMap<string, readonly UnplacedCrop[]>;
  readonly isLoading: boolean;
  readonly cropsError: unknown;
  readonly retryCrops: () => void;
  readonly plantsError: unknown;
  readonly retryPlants: () => void;
}

type ServerCropsByBed = ReadonlyMap<string, readonly LayoutCrop[]>;

const NO_INSTANCES: readonly PlantInstanceResponse[] = [];
const BED_IDS_SEPARATOR = '\n';

function useSortedBedIds(bedIds: readonly string[]): readonly string[] {
  const bedIdsKey = sortedUniqueIds(bedIds).join(BED_IDS_SEPARATOR);
  return useMemo(
    () => (bedIdsKey === '' ? [] : bedIdsKey.split(BED_IDS_SEPARATOR)),
    [bedIdsKey]
  );
}

function toServerCropsByBed(
  serverPlacedBeds: readonly PlacedBedSummary[]
): ServerCropsByBed {
  return new Map(serverPlacedBeds.map((bed) => [bed.id, bed.crops]));
}

function collectCropSources(
  bedIds: readonly string[],
  serverCrops: ServerCropsByBed,
  draftInstances: readonly PlantInstanceResponse[]
): readonly CropSource[] {
  const serverSources = bedIds.flatMap((bedId) =>
    (serverCrops.get(bedId) ?? []).map((crop) => ({ ...crop, bedId }))
  );
  const draftSources = draftInstances.map((instance) => ({
    ...instance,
    enteredAt: cropEnteredAt(instance)
  }));
  return [...serverSources, ...draftSources];
}

interface GroupedBedCrops {
  readonly cropsByBed: ReadonlyMap<string, readonly CropPlacementItem[]>;
  readonly unplacedByBed: ReadonlyMap<string, readonly UnplacedCrop[]>;
}

function groupCropsByBed(
  bedIds: readonly string[],
  sources: readonly CropSource[],
  plantsById: ReadonlyMap<string, PlantLayoutInfo | null>
): GroupedBedCrops {
  const cropsByBed = new Map<string, CropPlacementItem[]>(
    bedIds.map((bedId) => [bedId, []])
  );
  const unplacedByBed = new Map<string, UnplacedCrop[]>(
    bedIds.map((bedId) => [bedId, []])
  );
  for (const source of sources) {
    const plant = plantsById.get(source.plantId);
    const placed = resolveCrop(source, plant);
    if (placed) {
      cropsByBed.get(source.bedId)?.push(placed);
    } else {
      unplacedByBed.get(source.bedId)?.push(resolveUnplacedCrop(source, plant));
    }
  }
  return { cropsByBed, unplacedByBed };
}

function useDraftOnlyBedCrops(
  userId: string,
  draftOnlyBedIds: readonly string[]
) {
  const cropsQuery = useQuery({
    queryKey: plantInstanceKeys.byBeds(userId, draftOnlyBedIds),
    queryFn: () => getAllPlantInstancesByBeds(draftOnlyBedIds),
    enabled: Boolean(userId) && draftOnlyBedIds.length > 0,
    ...LOCATION_QUERY_DEFAULTS
  });
  const instances = cropsQuery.data?.data ?? NO_INSTANCES;
  const activeInstances = useMemo(
    () => instances.filter((instance) => instance.instanceStatus === 'active'),
    [instances]
  );
  return { cropsQuery, activeInstances };
}

export function useLocationBedCrops(
  beds: readonly ResolvedBed[],
  serverPlacedBeds: readonly PlacedBedSummary[]
): LocationBedCropsResult {
  const { user } = useAuth();
  const userId = user?.id ?? '';
  const serverCrops = useMemo(
    () => toServerCropsByBed(serverPlacedBeds),
    [serverPlacedBeds]
  );
  const bedIds = useSortedBedIds(beds.map((bed) => bed.id));
  const draftOnlyBedIds = useSortedBedIds(
    bedIds.filter((bedId) => !serverCrops.has(bedId))
  );
  const { cropsQuery, activeInstances } = useDraftOnlyBedCrops(
    userId,
    draftOnlyBedIds
  );

  const sources = useMemo(
    () => collectCropSources(bedIds, serverCrops, activeInstances),
    [bedIds, serverCrops, activeInstances]
  );
  const plantIds = useMemo(
    () => sources.map((source) => source.plantId),
    [sources]
  );
  const catalog = useLayoutPlantCatalog(plantIds);

  const { cropsByBed, unplacedByBed } = useMemo(
    () => groupCropsByBed(bedIds, sources, catalog.plantsById),
    [bedIds, sources, catalog.plantsById]
  );

  return {
    cropsByBed,
    unplacedByBed,
    isLoading: cropsQuery.isLoading || catalog.isLoading,
    cropsError: cropsQuery.error,
    retryCrops: () => void cropsQuery.refetch(),
    plantsError: catalog.error,
    retryPlants: catalog.retry
  };
}
