import { initialStatusFor } from '../../../../shared/utils/cropOrigin';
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
    growthStatus: initialStatusFor(bedsById?.get(input.bedId)?.bedType, input),
    version: 0,
    isNew: true,
    sownAt: input.sownAt,
    ...(input.holeId && { holeId: input.holeId }),
    ...(input.seedLotId && { seedLotId: input.seedLotId }),
    ...(input.variety && { variety: input.variety }),
    ...(input.sownHere && { sownHere: input.sownHere }),
    ...(input.boughtSeedling && { boughtSeedling: input.boughtSeedling })
  }));
}
