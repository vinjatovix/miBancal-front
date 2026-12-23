import {
  LAYOUT_MODES,
  type LayoutMode,
  type ResolvedBed
} from '../../../../components/beds/layout/utils/layoutTypes';
import { plantingRulesFor } from '../../../../shared/utils/bedPlantingRules';
import type { ActiveHoleSelection } from '../../../../shared/utils/sowingHole/holeSelection';
import { SEEDBED_TYPE, type BedType } from '../../../../types/Bed/Bed';
import {
  BRUSH_PATTERNS,
  PLANTING_TOOLS,
  type BrushPatternType,
  type PlantingToolMode
} from '../../../../types/PlantInstance/brushSelectionTypes';
import type { PlantListItem } from '../../../../types/Plants/Plant';

export function resolveActiveBed(
  beds: readonly ResolvedBed[],
  selectedBedId: string | null
): ResolvedBed | null {
  if (selectedBedId !== null) {
    return beds.find((bed) => bed.id === selectedBedId) ?? null;
  }
  return beds.length === 1 ? beds[0] : null;
}

export interface SowingSurfaceInput {
  readonly isPlanting: boolean;
  readonly toolMode: PlantingToolMode;
  readonly activeBedType: BedType | null;
  readonly hasActivePlant: boolean;
  readonly hasHoleSelection: boolean;
  readonly isSingleCropWithLot: boolean;
}

export interface SowingSurfaces {
  readonly selectionBar: boolean;
  readonly patternBar: boolean;
  readonly holeCard: boolean;
  readonly sowingControls: boolean;
}

function showsSelectionBar(input: SowingSurfaceInput): boolean {
  return input.isPlanting && input.toolMode === PLANTING_TOOLS.select;
}

function showsPatternBar(input: SowingSurfaceInput): boolean {
  return (
    input.isPlanting &&
    input.toolMode === PLANTING_TOOLS.brush &&
    plantingRulesFor(input.activeBedType).allowsBrushPatterns
  );
}

function showsHoleCard(input: SowingSurfaceInput): boolean {
  return (
    showsSelectionBar(input) &&
    (input.hasHoleSelection || input.isSingleCropWithLot)
  );
}

function sowsOnTap(toolMode: PlantingToolMode): boolean {
  return (
    toolMode === PLANTING_TOOLS.brush || toolMode === PLANTING_TOOLS.plantSingle
  );
}

export function sowsOnePlantPerTap(
  toolMode: PlantingToolMode,
  brushPattern: BrushPatternType
): boolean {
  if (toolMode === PLANTING_TOOLS.plantSingle) return true;
  return (
    toolMode === PLANTING_TOOLS.brush &&
    brushPattern === BRUSH_PATTERNS.individual
  );
}

function showsSowingControls(input: SowingSurfaceInput): boolean {
  return (
    input.isPlanting &&
    sowsOnTap(input.toolMode) &&
    input.hasActivePlant &&
    input.activeBedType === SEEDBED_TYPE
  );
}

export function resolveSowingSurfaces(
  input: SowingSurfaceInput
): SowingSurfaces {
  return {
    selectionBar: showsSelectionBar(input),
    patternBar: showsPatternBar(input),
    holeCard: showsHoleCard(input),
    sowingControls: showsSowingControls(input)
  };
}

export interface SowingSurfaceSources {
  readonly editor: {
    readonly mode: LayoutMode;
    readonly placedBeds: readonly ResolvedBed[];
  };
  readonly placement: {
    readonly toolMode: PlantingToolMode;
    readonly activePlant: PlantListItem | null;
    readonly holeSelection: ActiveHoleSelection | null;
    readonly selectedCrops: readonly { readonly seedLotId?: string | null }[];
  };
  readonly selectedBed: ResolvedBed | undefined;
}

export function sowingSurfaceInputFor({
  editor,
  placement,
  selectedBed
}: SowingSurfaceSources): SowingSurfaceInput {
  const { selectedCrops } = placement;
  const activeBed = resolveActiveBed(
    editor.placedBeds,
    selectedBed?.id ?? null
  );
  return {
    isPlanting: editor.mode === LAYOUT_MODES.plants,
    toolMode: placement.toolMode,
    activeBedType: activeBed?.bedType ?? null,
    hasActivePlant: Boolean(placement.activePlant),
    hasHoleSelection: placement.holeSelection !== null,
    isSingleCropWithLot:
      selectedCrops.length === 1 && Boolean(selectedCrops[0].seedLotId)
  };
}

export function sowingSurfacesFor(
  sources: SowingSurfaceSources
): SowingSurfaces {
  return resolveSowingSurfaces(sowingSurfaceInputFor(sources));
}
