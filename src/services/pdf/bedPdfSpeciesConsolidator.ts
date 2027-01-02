import { capitalizeFirstLetter } from '../../shared/utils/capitalizeFirstLetter';
import {
  CROP_PRESENCES,
  cropPresenceOf,
  sharedPresenceOf
} from '../../shared/utils/cropPresence';
import {
  extendPlantNumbers,
  type PlantNumbers
} from '../../shared/utils/plantNumbers';
import { groupHoleMarks } from '../../shared/utils/sowingHole/holeMarks';
import type {
  CropPlanMarker,
  SpeciesSummaryItem
} from '../../types/Export/BedPdfExport';
import type { CropPlacementItem } from '../../types/PlantInstance/plantPlacementTypes';

export interface BedSpeciesConsolidation {
  readonly summary: readonly SpeciesSummaryItem[];
  readonly markers: readonly CropPlanMarker[];
}

export interface BedSpeciesParams {
  readonly crops: readonly CropPlacementItem[];
  readonly plantNumbers: PlantNumbers;
  readonly today: string;
  readonly sowsInHoles: boolean;
}

function capitalizedOrNull(name: string | undefined): string | null {
  return name ? capitalizeFirstLetter(name) : null;
}

function summarize(
  crops: readonly CropPlacementItem[],
  numbers: PlantNumbers,
  today: string
): readonly SpeciesSummaryItem[] {
  const byPlant = new Map<string, CropPlacementItem[]>();
  for (const crop of crops) {
    const known = byPlant.get(crop.plantId);
    if (known) known.push(crop);
    else byPlant.set(crop.plantId, [crop]);
  }
  return [...byPlant]
    .map(([plantId, ofPlant]): SpeciesSummaryItem => {
      const [crop] = ofPlant;
      const counts = {
        [CROP_PRESENCES.planted]: 0,
        [CROP_PRESENCES.planned]: 0,
        [CROP_PRESENCES.toRemove]: 0
      };
      for (const one of ofPlant) counts[cropPresenceOf(one, today)] += 1;
      return {
        key: String(numbers.get(plantId)),
        plantId,
        commonName: capitalizeFirstLetter(crop.commonName),
        scientificName: capitalizedOrNull(crop.scientificName),
        familyName: capitalizedOrNull(crop.familyName),
        spacingCm: crop.vitalRadius * 2,
        counts
      };
    })
    .sort((left, right) => Number(left.key) - Number(right.key));
}

export function consolidateBedSpecies({
  crops,
  plantNumbers,
  today,
  sowsInHoles
}: BedSpeciesParams): BedSpeciesConsolidation {
  const numbers = extendPlantNumbers(plantNumbers, crops);
  const keyOf = (plantId: string) => String(numbers.get(plantId));
  const { marks, loose } = sowsInHoles
    ? groupHoleMarks(crops)
    : { marks: [], loose: crops };

  return {
    summary: summarize(crops, numbers, today),
    markers: [
      ...loose.map((crop) => ({
        id: crop.id,
        speciesKey: keyOf(crop.plantId),
        xCm: crop.position.x,
        yCm: crop.position.y,
        spaceRadiusCm: crop.vitalRadius,
        presence: cropPresenceOf(crop, today),
        count: 1
      })),
      ...marks.map((mark) => ({
        id: mark.id,
        speciesKey: keyOf(mark.plantId),
        xCm: mark.position.x,
        yCm: mark.position.y,
        spaceRadiusCm: null,
        presence: sharedPresenceOf(mark.crops, today),
        count: mark.count
      }))
    ]
  };
}
