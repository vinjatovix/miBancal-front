import {
  draggedPlantOf,
  isReadyToSow,
  isTransplanting
} from './interaction/interactionView';
import type { LayoutInteractionState } from './interaction/layoutInteractionTypes';

export const PLANTING_PANEL_VIEWS = {
  tabs: 'tabs',
  placing: 'placing',
  details: 'details'
} as const;

export type PlantingPanelView =
  (typeof PLANTING_PANEL_VIEWS)[keyof typeof PLANTING_PANEL_VIEWS];

interface PlantingPanelSituation {
  readonly state: LayoutInteractionState | undefined;
  readonly settledCropCount: number;
  readonly hasHole: boolean;
}

export function plantingPanelViewOf({
  state,
  settledCropCount,
  hasHole
}: PlantingPanelSituation): PlantingPanelView {
  if (isTransplanting(state)) {
    return hasHole ? PLANTING_PANEL_VIEWS.details : PLANTING_PANEL_VIEWS.tabs;
  }
  if (draggedPlantOf(state)) return PLANTING_PANEL_VIEWS.tabs;
  if (isReadyToSow(state)) return PLANTING_PANEL_VIEWS.placing;
  return settledCropCount > 0
    ? PLANTING_PANEL_VIEWS.details
    : PLANTING_PANEL_VIEWS.tabs;
}
