import { LAYOUT_SHORTCUT_IDS as IDS } from '../../../../components/beds/layout/shortcuts/shortcutVocabulary';
import {
  BRUSH_PATTERNS,
  PLANTING_TOOLS,
  type BrushPatternType,
  type PlantingToolMode
} from '../../../../types/PlantInstance/brushSelectionTypes';
import { duplicateBlockReason } from './cropDetails/duplicateBlockReason';
import { isPatternLocked } from './interaction/interactionView';
import { isPlanLocked } from './interaction/planSaving';
import type { LayoutInteraction } from './interaction/useLayoutInteraction';
import { patternControlOf } from './patternControl';
import type { useLayoutPlantPlacement } from './useLayoutPlantPlacement';
import type { LayoutSelectionReminder } from './useLayoutSelectionReminder';
import type { LayoutViewSurfaces } from './useLayoutViewSurfaces';

export interface LayoutCommand {
  readonly run: () => void;
  readonly isBlocked: boolean;
}

interface SelectionCommandSources {
  readonly placement: ReturnType<typeof useLayoutPlantPlacement>;
  readonly selectionReminder: LayoutSelectionReminder;
  readonly viewSurfaces: LayoutViewSurfaces;
}

interface ToolCommandSources {
  readonly placement: ReturnType<typeof useLayoutPlantPlacement>;
  readonly interaction: LayoutInteraction;
  readonly viewSurfaces: LayoutViewSurfaces;
  readonly cancelPendingPresses: () => void;
}

export function command(run: () => void, isBlocked = false): LayoutCommand {
  return { run, isBlocked };
}

export function selectionCommands(
  { placement, selectionReminder, viewSurfaces }: SelectionCommandSources,
  isBarVisible: boolean,
  isLocked: boolean
) {
  const { retirement } = placement;
  const { transplant } = viewSurfaces;
  const isBarBlocked =
    isLocked || !isBarVisible || placement.selectedCropCount === 0;
  return {
    [IDS.createReminder]: command(
      selectionReminder.open,
      isBarBlocked || !selectionReminder.plan.ok
    ),
    [IDS.transplantCrops]: command(
      transplant.open,
      isBarBlocked || transplant.block !== null
    ),
    [IDS.retireCrops]: command(
      retirement.open,
      isBarBlocked || !retirement.canRetire
    ),
    [IDS.duplicateCrops]: command(
      () => placement.duplicateSelectedCrops(),
      isBarBlocked ||
        duplicateBlockReason(placement.cropDetails.status) !== undefined
    ),
    [IDS.deleteCrops]: command(
      () => placement.deleteSelectedCrops(),
      isBarBlocked
    )
  };
}

export function toolCommands(
  {
    placement,
    interaction,
    viewSurfaces,
    cancelPendingPresses
  }: ToolCommandSources,
  isPatternBarVisible: boolean,
  allowsPatterns: boolean,
  isLocked: boolean
) {
  const tool = (mode: PlantingToolMode) =>
    command(() => placement.setToolMode(mode), isLocked);
  const isPatternBlocked =
    isPlanLocked(interaction.state) ||
    isPatternLocked(interaction.state) ||
    !isPatternBarVisible;
  const { choose } = patternControlOf(placement, viewSurfaces.transplant);
  const pattern = (type: BrushPatternType) =>
    command(() => choose(type), isPatternBlocked);
  const chooseIndividualBrush = () => {
    cancelPendingPresses();
    placement.setToolMode(
      PLANTING_TOOLS.brush,
      allowsPatterns ? BRUSH_PATTERNS.individual : undefined
    );
  };
  return {
    [IDS.selectTool]: tool(PLANTING_TOOLS.select),
    [IDS.brushTool]: tool(PLANTING_TOOLS.brush),
    [IDS.individualBrush]: command(chooseIndividualBrush, isLocked),
    [IDS.individualPattern]: pattern(BRUSH_PATTERNS.individual),
    [IDS.singleRowPattern]: pattern(BRUSH_PATTERNS.singleRow),
    [IDS.doubleRowPattern]: pattern(BRUSH_PATTERNS.doubleRow),
    [IDS.staggeredPattern]: pattern(BRUSH_PATTERNS.staggeredTriangle)
  };
}
