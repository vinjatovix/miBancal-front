import type { BedType } from '../../../types/Bed/Bed';
import type { LayoutCreateInput } from '../../../types/PlantInstance/plantPlacementTypes';
import { generateHoleOffsets } from './holeOffsets';

export interface ExpandHolePlacementsOptions {
  readonly input: LayoutCreateInput;
  readonly bedType?: BedType;
  readonly seedsPerHole?: number;
  readonly seedLotId?: string;
}

export function expandHolePlacements({
  input,
  bedType,
  seedsPerHole = 1,
  seedLotId
}: ExpandHolePlacementsOptions): readonly LayoutCreateInput[] {
  if (bedType !== 'seedbed') {
    return [input];
  }

  const count = Math.max(1, Math.round(seedsPerHole));
  const holeId = crypto.randomUUID();
  const effectiveSeedLotId = seedLotId ?? input.seedLotId;
  const offsets = generateHoleOffsets(count);

  return offsets.map((offset) => ({
    ...input,
    position: {
      x: Math.round((input.position.x + offset.x) * 1000) / 1000,
      y: Math.round((input.position.y + offset.y) * 1000) / 1000
    },
    holeId,
    ...(effectiveSeedLotId ? { seedLotId: effectiveSeedLotId } : {})
  }));
}
