import { plantingRulesFor } from '../../../../shared/utils/bedPlantingRules';
import type { BedType } from '../../../../types/Bed/Bed';
import type {
  LayoutCreateInput,
  NewCrop
} from '../../../../types/PlantInstance/plantPlacementTypes';

export function buildNewCrops(
  inputs: readonly LayoutCreateInput[],
  bedsById?: ReadonlyMap<string, { readonly bedType?: BedType }>
): readonly NewCrop[] {
  return inputs.map((input) => ({
    id: crypto.randomUUID(),
    bedId: input.bedId,
    plantId: input.plantId,
    commonName: input.commonName,
    scientificName: input.scientificName,
    position: input.position,
    vitalRadius: input.vitalRadius,
    growthStatus: plantingRulesFor(bedsById?.get(input.bedId)?.bedType)
      .initialGrowthStatus,
    version: 0,
    isNew: true,
    sownAt: input.sownAt,
    ...(input.holeId && { holeId: input.holeId }),
    ...(input.seedLotId && { seedLotId: input.seedLotId }),
    ...(input.variety && { variety: input.variety })
  }));
}
