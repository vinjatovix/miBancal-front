import type { QueryClient } from '@tanstack/react-query';

import type { LocationLayoutWithMeta } from '../../../../services/locations.service';
import { layoutCatalogKeys } from '../../../../shared/reactQuery/layoutCatalogKeys';
import { locationKeys } from '../../../../shared/reactQuery/locationKeys';
import type { PlantRoleScope } from '../../../../shared/reactQuery/plantKeys';
import { cropEnteredAt } from '../../../../shared/utils/cropEnteredAt';
import type {
  LayoutCrop,
  PlacedBedSummary
} from '../../../../types/Location/LocationLayout';
import type { PlantInstanceResponse } from '../../../../types/PlantInstance/PlantInstance';
import type { NewCrop } from '../../../../types/PlantInstance/plantPlacementTypes';
import type { PlantLayoutInfo } from '../../../../types/Plants/PlantLayoutInfo';

export interface ConfirmedCrops {
  readonly saved: readonly PlantInstanceResponse[];
  readonly removedIds: ReadonlySet<string>;
}

export interface ConfirmedCropsTarget {
  readonly locationId: string;
  readonly plantScope: PlantRoleScope;
}

function toLayoutCrop(instance: PlantInstanceResponse): LayoutCrop {
  const { id, plantId, position, growthStatus, version, seedLotId, holeId } =
    instance;
  return {
    id,
    plantId,
    growthStatus,
    version,
    enteredAt: cropEnteredAt(instance),
    ...(position && { position }),
    ...(seedLotId && { seedLotId }),
    ...(holeId && { holeId })
  };
}

function withConfirmed(
  bed: PlacedBedSummary,
  { saved, removedIds }: ConfirmedCrops
): PlacedBedSummary {
  const savedById = new Map(
    saved
      .filter(({ bedId }) => bedId === bed.id)
      .map((crop) => [crop.id, toLayoutCrop(crop)])
  );
  const hasRemovals = bed.crops.some(({ id }) => removedIds.has(id));
  if (savedById.size === 0 && !hasRemovals) return bed;
  const knownIds = new Set(bed.crops.map(({ id }) => id));
  return {
    ...bed,
    crops: [
      ...bed.crops
        .filter(({ id }) => !removedIds.has(id))
        .map((crop) => savedById.get(crop.id) ?? crop),
      ...[...savedById.values()].filter(({ id }) => !knownIds.has(id))
    ]
  };
}

function provisionalPlant({
  plantId,
  commonName,
  scientificName,
  vitalRadius
}: NewCrop): PlantLayoutInfo {
  return {
    id: plantId,
    identity: { name: { primary: commonName }, scientificName },
    traits: { spacingCm: { min: vitalRadius * 2 } }
  };
}

function keepUnknownPlants(
  queryClient: QueryClient,
  plantScope: PlantRoleScope,
  created: readonly NewCrop[]
): void {
  for (const crop of created) {
    queryClient.setQueryData<PlantLayoutInfo | null>(
      layoutCatalogKeys.plant(crop.plantId, plantScope),
      (known) => (known === undefined ? provisionalPlant(crop) : undefined),
      { updatedAt: 0 }
    );
  }
}

export function applyConfirmedCrops(
  queryClient: QueryClient,
  { locationId, plantScope }: ConfirmedCropsTarget,
  confirmed: ConfirmedCrops,
  created: readonly NewCrop[]
): void {
  const savedIds = new Set(confirmed.saved.map(({ id }) => id));
  keepUnknownPlants(
    queryClient,
    plantScope,
    created.filter(({ id }) => savedIds.has(id))
  );
  queryClient.setQueryData<LocationLayoutWithMeta>(
    locationKeys.layout(locationId),
    (cached) =>
      cached && {
        ...cached,
        layout: {
          ...cached.layout,
          placedBeds: cached.layout.placedBeds.map((bed) =>
            withConfirmed(bed, confirmed)
          )
        }
      }
  );
}
