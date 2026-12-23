import { LAYOUT_MODES } from '../../../../../components/beds/layout/utils/layoutTypes';
import { PLANTING_TOOLS } from '../../../../../types/PlantInstance/brushSelectionTypes';
import type { PlantListItem } from '../../../../../types/Plants/Plant';
import type { LayoutInteractionState } from './layoutInteractionTypes';
import { NO_SELECTED_CROPS } from './sowingTransitions';

export interface PlacingFlags {
  readonly isPlacingUnplaced: boolean;
  readonly isPlacingTransplant: boolean;
}

export function chosenPlantOf({
  activity
}: LayoutInteractionState): PlantListItem | null {
  return activity.mode === LAYOUT_MODES.plants ? activity.work.plant : null;
}

export function selectedCropIdsOf({
  activity
}: LayoutInteractionState): ReadonlySet<string> {
  return activity.mode === LAYOUT_MODES.plants
    ? activity.selectedCropIds
    : NO_SELECTED_CROPS;
}

function isReadyToSow({ activity }: LayoutInteractionState): boolean {
  return (
    activity.mode === LAYOUT_MODES.plants &&
    activity.work.kind !== PLANTING_TOOLS.select &&
    activity.work.plant !== null
  );
}

export function areAssociationLinesTransparent(
  state: LayoutInteractionState | undefined,
  { isPlacingUnplaced, isPlacingTransplant }: PlacingFlags
): boolean {
  if (isPlacingUnplaced || isPlacingTransplant) return true;
  return state !== undefined && isReadyToSow(state);
}
