import {
  PLANTING_TOOLS,
  type PlantingToolMode
} from '../../../../../types/PlantInstance/brushSelectionTypes';
import type { PlantListItem } from '../../../../../types/Plants/Plant';
import { type SowingGesture } from './gestureTypes';
import {
  SOWING_TASKS,
  type BrushWork,
  type SowingWork,
  type ToolWork
} from './layoutInteractionTypes';

export const NO_SELECTED_CROPS: ReadonlySet<string> = new Set();

export function restingBrush(plant: PlantListItem | null): BrushWork {
  return { kind: PLANTING_TOOLS.brush, plant, gesture: null };
}

export function restingWork(tool: PlantingToolMode): ToolWork {
  switch (tool) {
    case PLANTING_TOOLS.select:
      return { kind: PLANTING_TOOLS.select, plant: null, gesture: null };
    case PLANTING_TOOLS.brush:
      return restingBrush(null);
  }
}

export function atRest(work: ToolWork): ToolWork {
  return work.gesture === null ? work : { ...work, gesture: null };
}

export function isToolWork(work: SowingWork): work is ToolWork {
  return (
    work.kind === PLANTING_TOOLS.select || work.kind === PLANTING_TOOLS.brush
  );
}

export function toolOf(work: SowingWork): PlantingToolMode {
  switch (work.kind) {
    case PLANTING_TOOLS.select:
    case PLANTING_TOOLS.brush:
      return work.kind;
    case SOWING_TASKS.catalogDrag:
      return work.resting.kind;
    case SOWING_TASKS.transplant:
      return PLANTING_TOOLS.select;
  }
}

export function plantOf(work: SowingWork): PlantListItem | null {
  return work.kind === SOWING_TASKS.catalogDrag
    ? work.resting.plant
    : work.plant;
}

export function gestureOf(work: SowingWork): SowingGesture | null {
  return isToolWork(work) ? work.gesture : null;
}

export function withoutIds(
  ids: ReadonlySet<string>,
  removed: ReadonlySet<string>
): ReadonlySet<string> {
  const kept = [...ids].filter((id) => !removed.has(id));
  return kept.length === ids.size ? ids : new Set(kept);
}
