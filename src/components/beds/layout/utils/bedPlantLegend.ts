import { plannedDayOf } from '../../../../shared/utils/plannedCrop';
import type { PlantNumbers } from '../../../../shared/utils/plantNumbers';
import type { CropPlacementItem } from '../../../../types/PlantInstance/plantPlacementTypes';

export interface PlantLegendRow {
  readonly plantId: string;
  readonly number: number;
  readonly name: string;
  readonly total: number;
  readonly planned: number;
  readonly harvested: number;
  readonly dead: number;
}

function countWhere(
  crops: readonly CropPlacementItem[],
  matches: (crop: CropPlacementItem) => boolean
): number {
  return crops.filter(matches).length;
}

export function bedPlantLegend(
  crops: readonly CropPlacementItem[],
  numbers: PlantNumbers,
  today: string
): readonly PlantLegendRow[] {
  const cropsByPlant = new Map<string, CropPlacementItem[]>();
  for (const crop of crops) {
    const known = cropsByPlant.get(crop.plantId);
    if (known) known.push(crop);
    else cropsByPlant.set(crop.plantId, [crop]);
  }
  const isPlanned = (crop: CropPlacementItem) =>
    plannedDayOf(crop, today) !== null;
  return [...cropsByPlant]
    .flatMap(([plantId, ofPlant]) => {
      const number = numbers.get(plantId);
      if (number === undefined) return [];
      return [
        {
          plantId,
          number,
          name: ofPlant[0].commonName,
          total: ofPlant.length,
          planned: countWhere(ofPlant, isPlanned),
          harvested: countWhere(
            ofPlant,
            (crop) => !isPlanned(crop) && crop.growthStatus === 'harvested'
          ),
          dead: countWhere(
            ofPlant,
            (crop) => !isPlanned(crop) && crop.growthStatus === 'dead'
          )
        }
      ];
    })
    .sort((left, right) => left.number - right.number);
}
