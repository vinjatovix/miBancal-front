import type { Point } from '../../../../components/beds/layout/utils/layoutGeometry';
import type { ResolvedBed } from '../../../../components/beds/layout/utils/layoutTypes';
import {
  findBedAtPoint,
  globalToBedLocal
} from '../../../../components/beds/layout/utils/plantPlacementGeometry';
import { calculateDirectrix } from '../../../../components/beds/visualizer/utils/brushGeometry';
import { brushPatternPositions } from '../../../../components/beds/visualizer/utils/brushPatternPositions';
import { calculateVitalRadius } from '../../../../components/beds/visualizer/utils/spatialCollisions';
import { plantingRulesFor } from '../../../../shared/utils/bedPlantingRules';
import {
  evaluateHoleSowing,
  HOLE_SOWING_STATUSES
} from '../../../../shared/utils/sowingHole/holeSowingEvaluation';
import { isOnCropMark } from '../../../../shared/utils/sowingHole/holeMarks';
import type { Coordinates } from '../../../../types/PlantInstance/PlantInstance';
import {
  PLANTING_TOOLS,
  type BrushPatternType,
  type CursorPreview,
  type PlantingToolMode,
  type PointerHover
} from '../../../../types/PlantInstance/brushSelectionTypes';
import type { CropPlacementItem } from '../../../../types/PlantInstance/plantPlacementTypes';
import type { PlantListItem } from '../../../../types/Plants/Plant';
import { evaluateStroke } from './layoutBrushStroke';

export interface CursorPreviewInput {
  readonly hover: PointerHover | null;
  readonly toolMode: PlantingToolMode;
  readonly brushPattern: BrushPatternType;
  readonly activePlant: PlantListItem | null;
  readonly activeBedId: string | null;
  readonly beds: readonly ResolvedBed[];
  readonly cropsByBed: ReadonlyMap<string, readonly CropPlacementItem[]>;
  readonly seedCount: number | null;
  readonly isSuspended: boolean;
}

interface PlannedPosition {
  readonly local: Coordinates;
  readonly hasCollision: boolean;
  readonly isOutOfBounds: boolean;
}

interface SowingTarget {
  readonly bed: ResolvedBed;
  readonly local: Coordinates;
  readonly spacingCmMin: number | undefined;
  readonly vitalRadius: number;
}

function resolveSowableBed(
  input: CursorPreviewInput,
  global: Point
): ResolvedBed | null {
  const bed = findBedAtPoint(input.beds, global);
  if (!bed) return null;
  return bed.id === input.activeBedId ? bed : null;
}

function planSeedbed(
  { bed, local }: SowingTarget,
  input: CursorPreviewInput
): readonly PlannedPosition[] | null {
  if (input.seedCount === null) return null;
  const crops = input.cropsByBed.get(bed.id) ?? [];
  const { status } = evaluateHoleSowing(bed, local, input.seedCount, crops);
  return [
    {
      local,
      hasCollision:
        status === HOLE_SOWING_STATUSES.collision || isOnCropMark(local, crops),
      isOutOfBounds: status === HOLE_SOWING_STATUSES.outOfBounds
    }
  ];
}

function planBrush(
  { bed, local, spacingCmMin, vitalRadius }: SowingTarget,
  input: CursorPreviewInput
): readonly PlannedPosition[] {
  const positions = brushPatternPositions(
    input.brushPattern,
    calculateDirectrix(local, local),
    spacingCmMin
  );
  return evaluateStroke(
    bed,
    input.cropsByBed,
    positions,
    vitalRadius
  ).candidates.map((candidate) => ({
    local: candidate.position,
    hasCollision: candidate.omissionReason === 'collision',
    isOutOfBounds: candidate.omissionReason === 'out_of_bounds'
  }));
}

function planPositions(
  target: SowingTarget,
  input: CursorPreviewInput
): readonly PlannedPosition[] | null {
  if (!plantingRulesFor(target.bed.bedType).enforcesSpacing) {
    return planSeedbed(target, input);
  }
  return planBrush(target, input);
}

export function planCursorPreview(
  input: CursorPreviewInput
): CursorPreview | null {
  const { hover, activePlant } = input;
  if (input.toolMode !== PLANTING_TOOLS.brush) return null;
  if (!activePlant || !hover) return null;
  if (input.isSuspended) return null;
  const bed = resolveSowableBed(input, hover.global);
  if (!bed) return null;
  const spacingCmMin = activePlant.traits.spacingCm?.min;
  const vitalRadius = calculateVitalRadius(spacingCmMin);
  const target: SowingTarget = {
    bed,
    local: globalToBedLocal(bed, hover.global),
    spacingCmMin,
    vitalRadius
  };
  const positions = planPositions(target, input);
  if (!positions) return null;
  const commonName = activePlant.identity.name.primary;
  return {
    bedId: bed.id,
    items: positions.map((position, index) => ({
      id: `cursor-preview-${index}`,
      local: position.local,
      vitalRadius,
      commonName,
      hasCollision: position.hasCollision,
      isOutOfBounds: position.isOutOfBounds
    }))
  };
}
