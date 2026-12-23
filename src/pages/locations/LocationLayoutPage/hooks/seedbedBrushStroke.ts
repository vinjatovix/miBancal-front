import { t } from '../../../../i18n/core/t';
import type { ResolvedBed } from '../../../../components/beds/layout/utils/layoutTypes';
import { calculateVitalRadius } from '../../../../components/beds/visualizer/utils/spatialCollisions';
import type { Coordinates } from '../../../../types/PlantInstance/PlantInstance';
import type { PlantListItem } from '../../../../types/Plants/Plant';
import type { PlacingPlant } from './useLayoutPalettePlacement';

export function placedMessage(planted: number): string {
  return planted === 1
    ? t('bed.placement.brush_result_one')
    : t('bed.placement.brush_result_all', { planted: String(planted) });
}

export function applySeedbedStroke(
  positions: readonly Coordinates[],
  bed: ResolvedBed,
  plant: PlantListItem,
  placeHole: (
    center: Coordinates,
    bed: ResolvedBed,
    plant: PlacingPlant
  ) => readonly string[] | null,
  onSuccess: (message: string) => void,
  onWarning: (message: string) => void
): void {
  const placing = {
    plantId: plant.id,
    commonName: plant.identity.name.primary,
    vitalRadius: calculateVitalRadius(plant.traits.spacingCm?.min)
  };
  let plantedCount = 0;
  for (const pos of positions) {
    const placed = placeHole(pos, bed, placing);
    plantedCount += placed?.length ?? 0;
  }
  if (plantedCount === 0) {
    onWarning(t('bed.placement.brush_result_none'));
  } else {
    onSuccess(placedMessage(plantedCount));
  }
}
