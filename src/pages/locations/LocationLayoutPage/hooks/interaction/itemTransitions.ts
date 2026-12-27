import {
  ITEM_KINDS,
  LAYOUT_MODES
} from '../../../../../components/beds/layout/utils/layoutTypes';
import type { ItemGesture } from './gestureTypes';
import {
  INTERACTION_EVENTS,
  type ItemEvent,
  type ItemSelection,
  type LayoutInteractionState,
  type LayoutItem,
  type LostElements
} from './layoutInteractionTypes';

const NOTHING_SELECTED: ItemSelection = { kind: ITEM_KINDS.none };

function itemIdOf(item: ItemSelection): string | null {
  return item.kind === ITEM_KINDS.none ? null : item.id;
}

function isSameItem(a: ItemSelection, b: ItemSelection): boolean {
  return a.kind === b.kind && itemIdOf(a) === itemIdOf(b);
}

export function withoutItemGesture(
  state: LayoutInteractionState
): LayoutInteractionState {
  const { activity } = state;
  if (activity.mode !== LAYOUT_MODES.position || activity.gesture === null) {
    return state;
  }
  return { ...state, activity: { ...activity, gesture: null } };
}

function withItem(
  state: LayoutInteractionState,
  item: ItemSelection
): LayoutInteractionState {
  return isSameItem(state.item, item)
    ? state
    : { ...withoutItemGesture(state), item };
}

function withItemGesture(
  state: LayoutInteractionState,
  item: LayoutItem,
  gesture: ItemGesture
): LayoutInteractionState {
  const { activity } = state;
  if (activity.mode === LAYOUT_MODES.plants) return state;
  return {
    ...state,
    item,
    activity: {
      mode: LAYOUT_MODES.position,
      sowingTool: activity.sowingTool,
      gesture
    }
  };
}

export function reduceItem(
  state: LayoutInteractionState,
  event: ItemEvent
): LayoutInteractionState {
  switch (event.type) {
    case INTERACTION_EVENTS.itemSelected:
      return withItem(state, event.item);
    case INTERACTION_EVENTS.itemGestureStarted:
      return withItemGesture(state, event.item, event.gesture);
    case INTERACTION_EVENTS.itemGestureEnded:
      return withoutItemGesture(state);
  }
}

function isItemLost(
  item: ItemSelection,
  { bedIds, greenhouseIds }: LostElements
): boolean {
  switch (item.kind) {
    case ITEM_KINDS.none:
      return false;
    case ITEM_KINDS.bed:
      return bedIds.has(item.id);
    case ITEM_KINDS.greenhouse:
      return greenhouseIds.has(item.id);
  }
}

export function withoutLostItem(
  state: LayoutInteractionState,
  lost: LostElements
): LayoutInteractionState {
  return isItemLost(state.item, lost)
    ? withItem(state, NOTHING_SELECTED)
    : state;
}
