import { cropCountText } from '../../../../../components/beds/layout/CropDetailsCard/cropCountText';
import type { SelectedCropStatus } from '../../../../../components/beds/layout/cropGrowthStatusSelection';
import {
  LAYOUT_MODES,
  type ResolvedBed
} from '../../../../../components/beds/layout/utils/layoutTypes';
import { t } from '../../../../../i18n/core/t';
import type { CropGrowthStatus } from '../../../../../types/PlantInstance/PlantInstance';
import type { CropDetailsPanel } from '../cropDetails/useCropDetailsPanel';
import { areToolsLocked } from '../interaction/interactionView';
import { isPlanLocked } from '../interaction/planSaving';
import {
  selectedBedActions,
  type SelectedBedActionSources
} from '../selectedBedActions';
import { sowingSurfacesFor } from '../sowingSurfaces';
import {
  useGreenhouseCanvasProps,
  type GreenhouseDialogOpeners
} from '../useGreenhouseCanvasProps';
import type { LayoutEditor } from '../useLayoutEditor';
import type { useLayoutPlantPlacement } from '../useLayoutPlantPlacement';
import type { LayoutSelectionReminder } from '../useLayoutSelectionReminder';
import type { LayoutViewSurfaces } from '../useLayoutViewSurfaces';
import type { useLocationBedActions } from '../useLocationBedActions';
import {
  splitTouchActions,
  touchCropActions,
  touchItemActions,
  type SplitTouchActions
} from './touchSelectionActions';

export interface TouchSelectionStatus {
  readonly crops: readonly SelectedCropStatus[];
  readonly onChange: (status: CropGrowthStatus) => void;
}

export interface TouchSelection {
  readonly title: string;
  readonly actions: SplitTouchActions;
  readonly isDisabled: boolean;
  readonly clearLabel: string;
  readonly onClear: () => void;
  readonly details?: CropDetailsPanel;
  readonly status?: TouchSelectionStatus;
}

export interface UseTouchSelectionParams {
  readonly editor: LayoutEditor;
  readonly placement: ReturnType<typeof useLayoutPlantPlacement>;
  readonly selectedBed: ResolvedBed | undefined;
  readonly bedActions: ReturnType<typeof useLocationBedActions>;
  readonly bedActionSources: Pick<
    SelectedBedActionSources,
    'onViewAnomalies' | 'onDuplicateBed' | 'duplicateDisabledReason'
  >;
  readonly isDuplicating: boolean;
  readonly greenhouseDialogs: GreenhouseDialogOpeners;
  readonly viewSurfaces: LayoutViewSurfaces;
  readonly selectionReminder: LayoutSelectionReminder;
  readonly detailsPanel: CropDetailsPanel;
}

export function useTouchSelection({
  editor,
  placement,
  selectedBed,
  bedActions,
  bedActionSources,
  isDuplicating,
  greenhouseDialogs,
  viewSurfaces,
  selectionReminder,
  detailsPanel
}: UseTouchSelectionParams): TouchSelection | null {
  const state = placement.interaction?.state;
  const isLocked = isPlanLocked(state);
  const { greenhouseActions } = useGreenhouseCanvasProps(
    editor,
    isLocked,
    greenhouseDialogs
  );
  const { transplant } = viewSurfaces;

  if (editor.mode === LAYOUT_MODES.plants) {
    const showsCrops =
      sowingSurfacesFor({ editor, placement, selectedBed }).selectionBar &&
      placement.selectedCropCount > 0 &&
      !transplant.isPlacing;
    if (!showsCrops) return null;
    const crops = placement.selectedCrops.map((crop) => ({
      name: crop.commonName,
      status: crop.growthStatus
    }));
    return {
      title: cropCountText(placement.selectedCropCount),
      actions: splitTouchActions(
        touchCropActions({ placement, selectionReminder, transplant }),
        true
      ),
      isDisabled: isLocked || areToolsLocked(state),
      clearLabel: t('bed.layout.clear_selection'),
      onClear: placement.clearSelection,
      details: detailsPanel,
      status:
        crops.length > 0
          ? { crops, onChange: placement.changeSelectedCropsStatus }
          : undefined
    };
  }

  if (selectedBed) {
    const actions = touchItemActions(
      selectedBedActions({
        editor,
        bedActions,
        selectedBed,
        ...bedActionSources
      })
    );
    if (actions.length === 0) return null;
    return {
      title: selectedBed.name,
      actions: splitTouchActions(actions, false),
      isDisabled: isLocked || isDuplicating,
      clearLabel: t('bed.layout.deselect_bed'),
      onClear: bedActions.handleDeselectBed
    };
  }

  const greenhouse = editor.placedGreenhouses.find(
    ({ id }) => id === editor.selectedGreenhouseId
  );
  if (
    editor.mode !== LAYOUT_MODES.position ||
    !greenhouse ||
    !greenhouseActions
  ) {
    return null;
  }
  return {
    title: greenhouse.name,
    actions: splitTouchActions(touchItemActions(greenhouseActions), false),
    isDisabled: isLocked,
    clearLabel: t('bed.layout.greenhouse.deselect'),
    onClear: editor.deselectBed
  };
}
