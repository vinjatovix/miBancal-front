import {
  PLANTING_TOOLS,
  type PlantingToolMode
} from '../../../../../types/PlantInstance/brushSelectionTypes';
import type { PlantListItem } from '../../../../../types/Plants/Plant';
import { type SowingGesture } from './gestureTypes';
import {
  SOWING_TASKS,
  type SowingWork,
  type ToolWork
} from './layoutInteractionTypes';

export const NO_SELECTED_CROPS: ReadonlySet<string> = new Set();

export function restingWork(
  tool: PlantingToolMode,
  plant: PlantListItem | null
): ToolWork {
  switch (tool) {
    case PLANTING_TOOLS.select:
      return { kind: tool, plant, gesture: null };
    case PLANTING_TOOLS.brush:
      return { kind: tool, plant, gesture: null };
    case PLANTING_TOOLS.plantSingle:
      return { kind: tool, plant };
  }
}

export function isToolWork(work: SowingWork): work is ToolWork {
  return (
    work.kind === PLANTING_TOOLS.select ||
    work.kind === PLANTING_TOOLS.brush ||
    work.kind === PLANTING_TOOLS.plantSingle
  );
}

export function toolOf(work: SowingWork): PlantingToolMode {
  switch (work.kind) {
    case PLANTING_TOOLS.select:
    case PLANTING_TOOLS.brush:
    case PLANTING_TOOLS.plantSingle:
      return work.kind;
    case SOWING_TASKS.catalogDrag:
    case SOWING_TASKS.placeOne:
      return work.tool;
    case SOWING_TASKS.transplant:
      return PLANTING_TOOLS.select;
  }
}

export function plantOf(work: SowingWork): PlantListItem | null {
  return work.kind === SOWING_TASKS.placeOne ? null : work.plant;
}

export function gestureOf(work: SowingWork): SowingGesture | null {
  return isToolWork(work) ? (work.gesture ?? null) : null;
}

export function withoutIds(
  ids: ReadonlySet<string>,
  removed: ReadonlySet<string>
): ReadonlySet<string> {
  const kept = [...ids].filter((id) => !removed.has(id));
  return kept.length === ids.size ? ids : new Set(kept);
}
