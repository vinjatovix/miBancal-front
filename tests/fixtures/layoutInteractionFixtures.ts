import { LAYOUT_MODES } from '../../src/components/beds/layout/utils/layoutTypes';
import {
  BRUSH_PATTERNS,
  PLANTING_TOOLS
} from '../../src/types/PlantInstance/brushSelectionTypes';
import {
  ITEM_KINDS,
  type BrushWork,
  type LayoutInteractionState,
  type PlantsActivity,
  type PositionActivity,
  type ReadActivity,
  type SelectWork
} from '../../src/pages/locations/LocationLayoutPage/hooks/interaction/layoutInteractionTypes';

type ContextOverrides = Partial<
  Pick<LayoutInteractionState, 'item' | 'brushPattern'>
>;

type SowingOverrides<Work> = ContextOverrides &
  Partial<Pick<PlantsActivity, 'selectedCropIds'>> &
  Partial<Omit<Work, 'kind'>>;

function withContext(
  activity: LayoutInteractionState['activity'],
  {
    item = { kind: ITEM_KINDS.none },
    brushPattern = BRUSH_PATTERNS.individual
  }: ContextOverrides
): LayoutInteractionState {
  return { item, brushPattern, activity };
}

export function buildReadState({
  sowingTool = PLANTING_TOOLS.brush,
  ...context
}: ContextOverrides &
  Partial<Pick<ReadActivity, 'sowingTool'>> = {}): LayoutInteractionState {
  return withContext({ mode: LAYOUT_MODES.read, sowingTool }, context);
}

export function buildPositionState({
  sowingTool = PLANTING_TOOLS.brush,
  ...context
}: ContextOverrides &
  Partial<Pick<PositionActivity, 'sowingTool'>> = {}): LayoutInteractionState {
  return withContext({ mode: LAYOUT_MODES.position, sowingTool }, context);
}

export function buildSelectState({
  selectedCropIds = new Set(),
  plant = null,
  ...context
}: SowingOverrides<SelectWork> = {}): LayoutInteractionState {
  return withContext(
    {
      mode: LAYOUT_MODES.plants,
      selectedCropIds,
      work: { kind: PLANTING_TOOLS.select, plant }
    },
    context
  );
}

export function buildBrushState({
  selectedCropIds = new Set(),
  plant = null,
  ...context
}: SowingOverrides<BrushWork> = {}): LayoutInteractionState {
  return withContext(
    {
      mode: LAYOUT_MODES.plants,
      selectedCropIds,
      work: { kind: PLANTING_TOOLS.brush, plant }
    },
    context
  );
}
