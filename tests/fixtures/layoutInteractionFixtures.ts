import {
  ITEM_KINDS,
  LAYOUT_MODES
} from '../../src/components/beds/layout/utils/layoutTypes';
import {
  BRUSH_PATTERNS,
  PLANTING_TOOLS
} from '../../src/types/PlantInstance/brushSelectionTypes';
import {
  SOWING_TASKS,
  type BrushWork,
  type CatalogDragWork,
  type LayoutItem,
  type PlaceOneWork,
  type TransplantWork,
  type LayoutInteractionState,
  type PlantsActivity,
  type PositionActivity,
  type ReadActivity,
  type SelectWork
} from '../../src/pages/locations/LocationLayoutPage/hooks/interaction/layoutInteractionTypes';

import type {
  CropDragGesture,
  ItemGesture,
  StrokeGesture
} from '../../src/pages/locations/LocationLayoutPage/hooks/interaction/gestureTypes';
import {
  buildBedRotationGesture,
  buildCropDragGesture,
  buildGroupDragGesture,
  buildItemDragGesture,
  buildMarqueeGesture,
  buildStrokeGesture
} from './interactionGestureFixtures';
import { buildPlantListItem } from './plants/buildPlantListItem';
import { TRANSPLANT_STAGES } from './transplantStageFixtures';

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
  return withContext(
    { mode: LAYOUT_MODES.position, sowingTool, gesture: null },
    context
  );
}

export function buildSelectState({
  selectedCropIds = new Set(),
  plant = null,
  gesture = null,
  ...context
}: SowingOverrides<SelectWork> = {}): LayoutInteractionState {
  return withContext(
    {
      mode: LAYOUT_MODES.plants,
      selectedCropIds,
      work: { kind: PLANTING_TOOLS.select, plant, gesture }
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
  return withContext(
    {
      mode: LAYOUT_MODES.position,
      sowingTool: PLANTING_TOOLS.brush,
      gesture
    },
    { item }
  );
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
  plant,
  gesture = buildMarqueeGesture(),
  ...rest
}: SowingOverrides<SelectWork> = {}): LayoutInteractionState {
  return buildSelectState({ ...rest, plant, gesture });
}

export function buildGroupDragState({
  plant,
  gesture = buildGroupDragGesture(),
  ...rest
}: SowingOverrides<SelectWork> = {}): LayoutInteractionState {
  return buildSelectState({ ...rest, plant, gesture });
}

export function buildCropDragState({
  plant = null,
  gesture = buildCropDragGesture(),
  ...rest
}: SowingOverrides<{
  readonly plant: BrushWork['plant'];
  readonly gesture: CropDragGesture;
}> = {}): LayoutInteractionState {
  return buildPlantsState({ kind: PLANTING_TOOLS.brush, plant, gesture }, rest);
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
  tool = PLANTING_TOOLS.brush,
  plant = null,
  ...rest
}: SowingOverrides<CatalogDragWork> = {}): LayoutInteractionState {
  return buildPlantsState(
    { kind: SOWING_TASKS.catalogDrag, dragged, tool, plant },
    rest
  );
}

export function buildPlaceOneState({
  tool = PLANTING_TOOLS.brush,
  bedId = 'bed-1',
  cropId = 'crop-1',
  ...rest
}: SowingOverrides<PlaceOneWork> = {}): LayoutInteractionState {
  return buildPlantsState(
    { kind: SOWING_TASKS.placeOne, tool, bedId, cropId },
    rest
  );
}

export function buildTransplantState({
  stage = TRANSPLANT_STAGES.choosing(),
  plant = null,
  selectedCropIds = new Set(['crop-1']),
  ...context
}: SowingOverrides<TransplantWork> = {}): LayoutInteractionState {
  return buildPlantsState(
    { kind: SOWING_TASKS.transplant, plant, stage },
    { selectedCropIds, ...context }
  );
}
