import type { BedType } from '../../types/Bed/Bed';
import type {
  Coordinates,
  CropGrowthStatus
} from '../../types/PlantInstance/PlantInstance';

export interface BedPlantingRules {
  readonly enforcesSpacing: boolean;
  readonly allowsBrushPatterns: boolean;
  readonly initialGrowthStatus: CropGrowthStatus;
}

const DEFAULT_PLANTING_RULES: BedPlantingRules = {
  enforcesSpacing: true,
  allowsBrushPatterns: true,
  initialGrowthStatus: 'planted'
};

const PLANTING_RULES_BY_TYPE: Partial<Record<BedType, BedPlantingRules>> = {
  seedbed: {
    enforcesSpacing: false,
    allowsBrushPatterns: false,
    initialGrowthStatus: 'seeded'
  }
};

export function plantingRulesFor(bedType?: BedType | null): BedPlantingRules {
  return (bedType && PLANTING_RULES_BY_TYPE[bedType]) ?? DEFAULT_PLANTING_RULES;
}

export function occupiesSamePosition(a: Coordinates, b: Coordinates): boolean {
  return a.x === b.x && a.y === b.y;
}
