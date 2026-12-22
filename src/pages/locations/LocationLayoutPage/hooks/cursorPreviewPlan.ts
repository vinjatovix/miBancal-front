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
import { evaluateHoleSowing } from '../../../../shared/utils/sowingHole/holeSowingEvaluation';
import type { Coordinates } from '../../../../types/PlantInstance/PlantInstance';
import type {
  BrushPatternType,
  CursorPreview,
  PlantingToolMode,
  PointerHover
} from '../../../../types/PlantInstance/brushSelectionTypes';
import type { CropPlacementItem } from '../../../../types/PlantInstance/plantPlacementTypes';
import type { PlantListItem } from '../../../../types/Plants/Plant';
import { evaluateStroke } from './layoutBrushStroke';
import { evaluateStoredPlacement } from './layoutPlantingOperations';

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
  if (input.toolMode === 'brush' && bed.id !== input.activeBedId) return null;
  return bed;
}

function planSeedbed(
  { bed, local }: SowingTarget,
  input: CursorPreviewInput
): readonly PlannedPosition[] | null {
  if (input.seedCount === null) return null;
  const { status } = evaluateHoleSowing(
    bed,
    local,
    input.seedCount,
    input.cropsByBed.get(bed.id) ?? []
  );
  return [
    {
      local,
      hasCollision: status === 'collision',
      isOutOfBounds: status === 'out-of-bounds'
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

function planSingle(
  { bed, local, vitalRadius }: SowingTarget,
  input: CursorPreviewInput
): readonly PlannedPosition[] {
  const { hasCollision, isOutOfBounds } = evaluateStoredPlacement(
    bed,
    local,
    vitalRadius,
    input.cropsByBed.get(bed.id) ?? []
  );
  return [{ local, hasCollision, isOutOfBounds }];
}

function planPositions(
  target: SowingTarget,
  input: CursorPreviewInput
): readonly PlannedPosition[] | null {
  if (!plantingRulesFor(target.bed.bedType).enforcesSpacing) {
    return planSeedbed(target, input);
  }
  return input.toolMode === 'brush'
    ? planBrush(target, input)
    : planSingle(target, input);
}

export function planCursorPreview(
  input: CursorPreviewInput
): CursorPreview | null {
  const { hover, activePlant } = input;
  if (input.toolMode === 'select' || !activePlant || !hover) return null;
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
      hasCollision: position.hasCollision || hover.isOverCrop,
      isOutOfBounds: position.isOutOfBounds
    }))
  };
}
