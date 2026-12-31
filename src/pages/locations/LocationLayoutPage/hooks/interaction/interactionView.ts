import {
  ITEM_KINDS,
  LAYOUT_MODES,
  type ItemKind
} from '../../../../../components/beds/layout/utils/layoutTypes';
import { PLANTING_TOOLS } from '../../../../../types/PlantInstance/brushSelectionTypes';
import type { PlantListItem } from '../../../../../types/Plants/Plant';
import {
  TRANSPLANT_PHASES,
  type TransplantPhase,
  type TransplantSession
} from '../transplantSession';
import type { PlacementEntry } from '../useLayoutDraft';
import {
  ITEM_GESTURES,
  SOWING_GESTURES,
  type ItemGesture,
  type SowingGesture,
  type UnplacedStrokeGesture
} from './gestureTypes';
import {
  SOWING_TASKS,
  type LayoutInteractionState,
  type LayoutItem,
  type PlantsActivity,
  type SowingWork,
  type TransplantStage
} from './layoutInteractionTypes';
import { gestureOf, NO_SELECTED_CROPS, plantOf, toolOf } from './sowingWork';

type MaybeState = LayoutInteractionState | undefined;

function workOf(state: MaybeState): SowingWork | null {
  return state?.activity.mode === LAYOUT_MODES.plants
    ? state.activity.work
    : null;
}

export function chosenPlantOf(
  state: LayoutInteractionState
): PlantListItem | null {
  const work = workOf(state);
  return work && plantOf(work);
}

export interface ItemDragView {
  readonly id: string;
  readonly from: readonly PlacementEntry[];
}

export function itemGestureOf(state: MaybeState): ItemGesture | null {
  return state?.activity.mode === LAYOUT_MODES.position
    ? state.activity.gesture
    : null;
}

export function itemDragOf(
  state: LayoutInteractionState,
  kind: LayoutItem['kind']
): ItemDragView | null {
  const { item } = state;
  const gesture = itemGestureOf(state);
  return item.kind === kind && gesture?.kind === ITEM_GESTURES.itemDrag
    ? { id: item.id, from: gesture.from }
    : null;
}

export function draggedPlantOf(state: MaybeState): PlantListItem | null {
  const work = workOf(state);
  return work?.kind === SOWING_TASKS.catalogDrag ? work.dragged : null;
}

export function resolveItemDrag(state: MaybeState): ItemKind | undefined {
  if (!state) return undefined;
  const gesture = itemGestureOf(state);
  return gesture?.kind === ITEM_GESTURES.itemDrag
    ? state.item.kind
    : ITEM_KINDS.none;
}

export function transplantStageOf(state: MaybeState): TransplantStage | null {
  const work = workOf(state);
  return work?.kind === SOWING_TASKS.transplant ? work.stage : null;
}

export function sowingGestureOf(state: MaybeState): SowingGesture | null {
  const work = workOf(state);
  return work && gestureOf(work);
}

export function selectedCropIdsOf({
  activity
}: LayoutInteractionState): ReadonlySet<string> {
  return activity.mode === LAYOUT_MODES.plants
    ? activity.selectedCropIds
    : NO_SELECTED_CROPS;
}

export function settledSelectionOf(
  state: LayoutInteractionState
): ReadonlySet<string> {
  const work = workOf(state);
  if (!work || work.kind === SOWING_TASKS.transplant) return NO_SELECTED_CROPS;
  if (toolOf(work) !== PLANTING_TOOLS.select) return NO_SELECTED_CROPS;
  const gesture = gestureOf(work);
  return gesture && 'previousSelection' in gesture
    ? gesture.previousSelection
    : selectedCropIdsOf(state);
}

const PLACING_PHASES: ReadonlySet<TransplantPhase> = new Set([
  TRANSPLANT_PHASES.placing,
  TRANSPLANT_PHASES.resolvingPending,
  TRANSPLANT_PHASES.submitting
]);

export function isBrushReadyForUnplaced(state: MaybeState): boolean {
  const work = workOf(state);
  return work?.kind === PLANTING_TOOLS.brush && work.plant === null;
}

export function unplacedStrokeOf(
  state: MaybeState
): UnplacedStrokeGesture | null {
  const gesture = sowingGestureOf(state);
  return gesture?.kind === SOWING_GESTURES.unplacedStroke ? gesture : null;
}

export function isUnplacedStrokeInProgress(state: MaybeState): boolean {
  return unplacedStrokeOf(state) !== null;
}

function isTransplanting(state: MaybeState): boolean {
  return transplantStageOf(state) !== null;
}

function isTransplantOnPlan(state: MaybeState): boolean {
  const stage = transplantStageOf(state);
  return stage !== null && PLACING_PHASES.has(stage.phase);
}

export function placingSessionOf(state: MaybeState): TransplantSession | null {
  const stage = transplantStageOf(state);
  switch (stage?.phase) {
    case TRANSPLANT_PHASES.placing:
    case TRANSPLANT_PHASES.resolvingPending:
      return stage.session;
    case TRANSPLANT_PHASES.submitting:
      return stage.from === TRANSPLANT_PHASES.placing ? stage.session : null;
    default:
      return null;
  }
}

export function areModesLocked(state: MaybeState): boolean {
  return isTransplanting(state);
}

export function areToolsLocked(state: MaybeState): boolean {
  return isTransplanting(state);
}

export function isCatalogLocked(state: MaybeState): boolean {
  return isTransplanting(state);
}

export function isCropSelectLocked(state: MaybeState): boolean {
  return isUnplacedStrokeInProgress(state) || isTransplantOnPlan(state);
}

export function isHoleCardLocked(state: MaybeState): boolean {
  return isTransplanting(state);
}

function isReadyToSow(state: MaybeState): boolean {
  const work = workOf(state);
  return work?.kind === PLANTING_TOOLS.brush && work.plant !== null;
}

export function areAssociationLinesTransparent(state: MaybeState): boolean {
  return isReadyToSow(state) || isTransplantOnPlan(state);
}

function isDrawingTransplant(state: MaybeState): boolean {
  const stage = transplantStageOf(state);
  return stage?.phase === TRANSPLANT_PHASES.placing && stage.track !== null;
}

export function isPatternLocked(state: MaybeState): boolean {
  const stage = transplantStageOf(state);
  return stage === null
    ? isUnplacedStrokeInProgress(state)
    : stage.phase !== TRANSPLANT_PHASES.placing || stage.track !== null;
}

export function isGestureInProgress(state: MaybeState): boolean {
  return (
    itemGestureOf(state) !== null ||
    sowingGestureOf(state) !== null ||
    isDrawingTransplant(state)
  );
}

export const ESCAPE_STEPS = {
  none: 'none',
  cancelGesture: 'cancelGesture',
  cancelTransplant: 'cancelTransplant',
  clearSelection: 'clearSelection',
  releasePlant: 'releasePlant',
  deselectItem: 'deselectItem'
} as const;

export type EscapeStep = (typeof ESCAPE_STEPS)[keyof typeof ESCAPE_STEPS];

export interface EscapeConditions {
  readonly isSaving: boolean;
}

function toolEscapeStep(
  { work, selectedCropIds }: PlantsActivity,
  { isSaving }: EscapeConditions
): EscapeStep {
  const hasSelection = selectedCropIds.size > 0;
  const clearSelection = isSaving
    ? ESCAPE_STEPS.none
    : ESCAPE_STEPS.clearSelection;
  if (work.kind === PLANTING_TOOLS.select && hasSelection)
    return clearSelection;
  if (plantOf(work)) return ESCAPE_STEPS.releasePlant;
  return hasSelection ? clearSelection : ESCAPE_STEPS.none;
}

function sowingEscapeStep(
  activity: PlantsActivity,
  conditions: EscapeConditions
): EscapeStep {
  const { work } = activity;
  switch (work.kind) {
    case SOWING_TASKS.catalogDrag:
      return ESCAPE_STEPS.none;
    case SOWING_TASKS.transplant:
      return work.stage.phase === TRANSPLANT_PHASES.placing
        ? ESCAPE_STEPS.cancelTransplant
        : ESCAPE_STEPS.none;
    case PLANTING_TOOLS.select:
    case PLANTING_TOOLS.brush:
      return toolEscapeStep(activity, conditions);
  }
}

export function escapeStep(
  state: LayoutInteractionState,
  conditions: EscapeConditions
): EscapeStep {
  if (isGestureInProgress(state)) return ESCAPE_STEPS.cancelGesture;
  const { activity, item } = state;
  switch (activity.mode) {
    case LAYOUT_MODES.read:
      return ESCAPE_STEPS.none;
    case LAYOUT_MODES.position:
      return item.kind === ITEM_KINDS.none
        ? ESCAPE_STEPS.none
        : ESCAPE_STEPS.deselectItem;
    case LAYOUT_MODES.plants:
      return sowingEscapeStep(activity, conditions);
  }
}
