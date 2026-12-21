import type { PlantFamilyRef } from '../../../../types/FamilySummary';
import type { LayoutCrop } from '../../../../types/Location/LocationLayout';
import type {
  CropPlacementItem,
  UnplacedCrop
} from '../../../../types/PlantInstance/plantPlacementTypes';
import type { PlantLayoutInfo } from '../../../../types/Plants/PlantLayoutInfo';
import { toCropGrowthStatusView } from '../../../../shared/utils/cropGrowthStatus';
import { calculateVitalRadius } from './spatialCollisions';

export type CropSource = LayoutCrop & { readonly bedId: string };

export function resolveFamilyId(
  family: PlantFamilyRef | undefined
): string | undefined {
  if (!family) return undefined;
  return typeof family === 'string' ? family : family.id;
}

function resolveFamilyName(
  family: PlantFamilyRef | undefined
): string | undefined {
  if (!family || typeof family === 'string') return undefined;
  return family.name;
}

export function resolveUnplacedCrop(
  instance: Omit<CropSource, 'position'>,
  plant: PlantLayoutInfo | null | undefined,
  etag?: string
): UnplacedCrop {
  const spacingMin = plant?.traits.spacingCm?.min;
  return {
    id: instance.id,
    bedId: instance.bedId,
    plantId: instance.plantId,
    commonName: plant?.identity.name.primary ?? instance.plantId,
    scientificName: plant?.identity.scientificName,
    familyId: resolveFamilyId(plant?.identity.family),
    familyName: resolveFamilyName(plant?.identity.family),
    genus: plant?.identity.genus,
    vitalRadius: calculateVitalRadius(spacingMin),
    growthStatus: toCropGrowthStatusView(instance.growthStatus),
    etag,
    version: instance.version,
    enteredAt: instance.enteredAt,
    holeId: instance.holeId,
    seedLotId: instance.seedLotId
  };
}

export function resolveCrop(
  instance: CropSource,
  plant: PlantLayoutInfo | null | undefined,
  etag?: string
): CropPlacementItem | null {
  const { position } = instance;
  if (!position) return null;
  return { ...resolveUnplacedCrop(instance, plant, etag), position };
}
