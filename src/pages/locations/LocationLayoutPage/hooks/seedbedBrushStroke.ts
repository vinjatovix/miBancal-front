import { t } from '../../../../i18n/core/t';
import type { ResolvedBed } from '../../../../components/beds/layout/utils/layoutTypes';
import type { Coordinates } from '../../../../types/PlantInstance/PlantInstance';
import type { PlaceHole, PlacingPlant } from './useLayoutPalettePlacement';

export function placedMessage(planted: number): string {
  return planted === 1
    ? t('bed.placement.brush_result_one')
    : t('bed.placement.brush_result_all', { planted: String(planted) });
}

export function applySeedbedStroke(
  positions: readonly Coordinates[],
  bed: ResolvedBed,
  placing: PlacingPlant,
  placeHole: PlaceHole,
  onSuccess: (message: string) => void,
  onWarning: (message: string) => void
): void {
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
