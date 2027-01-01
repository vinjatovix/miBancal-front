import {
  ITEM_KINDS,
  LAYOUT_MODES
} from '../../src/components/beds/layout/utils/layoutTypes';
import {
  BRUSH_PATTERNS,
  PLANTING_TOOLS
} from '../../src/types/PlantInstance/brushSelectionTypes';
import {
  INTERACTION_EVENTS,
  SOWING_TASKS,
  type BrushWork,
  type CatalogDragWork,
  type LayoutItem,
  type TransplantWork,
  type LayoutInteractionState,
  type PlantsActivity,
  type SelectWork,
  type SowingEvent
} from '../../src/pages/locations/LocationLayoutPage/hooks/interaction/layoutInteractionTypes';
import { restingBrush } from '../../src/pages/locations/LocationLayoutPage/hooks/interaction/sowingWork';
import { SAVE_PHASES } from '../../src/pages/locations/LocationLayoutPage/hooks/interaction/savePhases';
import type {
  ItemGesture,
  StrokeGesture,
  UnplacedStrokeGesture
} from '../../src/pages/locations/LocationLayoutPage/hooks/interaction/gestureTypes';
import {
  buildBedRotationGesture,
  buildGroupDragGesture,
  buildItemDragGesture,
  buildMarqueeGesture,
  buildStrokeGesture,
  buildUnplacedStrokeGesture
} from './interactionGestureFixtures';
import { buildPlantListItem } from './plants/buildPlantListItem';
import { TRANSPLANT_STAGES } from './transplantStageFixtures';

type CropsSelectedEvent = Extract<
  SowingEvent,
  { readonly type: typeof INTERACTION_EVENTS.cropsSelected }
>;

export function buildCropsSelected(
  ids: ReadonlySet<string>,
  bedIdByCrop: ReadonlyMap<string, string> = new Map()
): CropsSelectedEvent {
  return {
    type: INTERACTION_EVENTS.cropsSelected,
    ids,
    bedIdByCrop
  };
}

type ContextOverrides = Partial<
  Pick<LayoutInteractionState, 'item' | 'brushPattern' | 'saving'>
>;

type SowingOverrides<Work> = ContextOverrides &
  Partial<Pick<PlantsActivity, 'selectedCropIds'>> &
  Partial<Omit<Work, 'kind'>>;

function withContext(
  activity: LayoutInteractionState['activity'],
  {
    item = { kind: ITEM_KINDS.none },
    brushPattern = BRUSH_PATTERNS.individual,
    saving = SAVE_PHASES.idle
  }: ContextOverrides
): LayoutInteractionState {
  return { item, brushPattern, activity, saving };
}

export function buildReadState(
  context: ContextOverrides = {}
): LayoutInteractionState {
  return withContext({ mode: LAYOUT_MODES.read }, context);
}

export function buildPositionState(
  context: ContextOverrides = {}
): LayoutInteractionState {
  return withContext({ mode: LAYOUT_MODES.position, gesture: null }, context);
}

type SelectOverrides = SowingOverrides<Omit<SelectWork, 'plant'>>;

export function buildSelectState({
  selectedCropIds = new Set(),
  gesture = null,
  ...context
}: SelectOverrides = {}): LayoutInteractionState {
  return withContext(
    {
      mode: LAYOUT_MODES.plants,
      selectedCropIds,
      work: { kind: PLANTING_TOOLS.select, plant: null, gesture }
    },
    context
  );
}

export function buildBrushState({
  selectedCropIds = new Set(),
  plant = null,
  ...context
}: SowingOverrides<Omit<BrushWork, 'gesture'>> = {}): LayoutInteractionState {
  return withContext(
    {
      mode: LAYOUT_MODES.plants,
      selectedCropIds,
      work: { kind: PLANTING_TOOLS.brush, plant, gesture: null }
    },
    context
  );
}

const BED: LayoutItem = { kind: ITEM_KINDS.bed, id: 'bed-1' };

function buildItemGestureState(
  gesture: ItemGesture,
  item: LayoutItem
): LayoutInteractionState {
  return withContext({ mode: LAYOUT_MODES.position, gesture }, { item });
}

export function buildItemDragState(item = BED): LayoutInteractionState {
  return buildItemGestureState(buildItemDragGesture(item.id), item);
}

export function buildBedRotationState(item = BED): LayoutInteractionState {
  return buildItemGestureState(buildBedRotationGesture(item.id), item);
}

function buildPlantsState(
  work: PlantsActivity['work'],
  {
    selectedCropIds = new Set(),
    ...context
  }: ContextOverrides & Partial<Pick<PlantsActivity, 'selectedCropIds'>>
): LayoutInteractionState {
  return withContext(
    { mode: LAYOUT_MODES.plants, selectedCropIds, work },
    context
  );
}

export function buildMarqueeState({
  gesture = buildMarqueeGesture(),
  ...rest
}: SelectOverrides = {}): LayoutInteractionState {
  return buildSelectState({ ...rest, gesture });
}

export function buildGroupDragState({
  gesture = buildGroupDragGesture(),
  ...rest
}: SelectOverrides = {}): LayoutInteractionState {
  return buildSelectState({ ...rest, gesture });
}

export function buildStrokeState({
  plant = buildPlantListItem(),
  gesture = buildStrokeGesture(),
  ...rest
}: SowingOverrides<
  Extract<BrushWork, { readonly gesture: StrokeGesture }>
> = {}): LayoutInteractionState {
  return buildPlantsState({ kind: PLANTING_TOOLS.brush, plant, gesture }, rest);
}

export function buildCatalogDragState({
  dragged = buildPlantListItem(),
  resting = restingBrush(null),
  ...rest
}: SowingOverrides<CatalogDragWork> = {}): LayoutInteractionState {
  return buildPlantsState(
    { kind: SOWING_TASKS.catalogDrag, dragged, resting },
    rest
  );
}

export function buildUnplacedStrokeState({
  gesture = buildUnplacedStrokeGesture(),
  selectedCropIds = new Set(['crop-1', 'crop-2']),
  ...context
}: SowingOverrides<{
  readonly gesture: UnplacedStrokeGesture;
}> = {}): LayoutInteractionState {
  return buildPlantsState(
    { kind: PLANTING_TOOLS.brush, plant: null, gesture },
    { selectedCropIds, ...context }
  );
}

export function buildTransplantState({
  stage = TRANSPLANT_STAGES.choosing(),
  selectedCropIds = new Set(['crop-1']),
  ...context
}: SowingOverrides<
  Omit<TransplantWork, 'plant'>
> = {}): LayoutInteractionState {
  return buildPlantsState(
    { kind: SOWING_TASKS.transplant, plant: null, stage },
    { selectedCropIds, ...context }
  );
}
