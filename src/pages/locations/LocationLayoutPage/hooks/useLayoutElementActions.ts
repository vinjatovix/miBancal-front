import type { ResolvedBed } from '../../../../components/beds/layout/utils/layoutTypes';
import type { useBedViewport } from '../../../../components/beds/visualizer/hooks/useBedViewport';
import type { LocationLayoutResponse } from '../../../../types/Location/LocationLayout';
import { useEditorGreenhouseCreation } from './useGreenhouseCreation';
import { useGreenhouseManagement } from './useGreenhouseManagement';
import { useLayoutBedDuplication } from './useLayoutBedDuplication';
import type { LayoutEditor } from './useLayoutEditor';
import { useLayoutFitToView } from './useLayoutFitToView';
import type { useLayoutPlantPlacement } from './useLayoutPlantPlacement';
import { useLocationBedActions } from './useLocationBedActions';

interface UseLayoutElementActionsParams {
  readonly locationId: string;
  readonly layout: LocationLayoutResponse;
  readonly editor: LayoutEditor;
  readonly placement: ReturnType<typeof useLayoutPlantPlacement>;
  readonly viewport: ReturnType<typeof useBedViewport>;
  readonly selectedBed: ResolvedBed | undefined;
}

export function useLayoutElementActions({
  locationId,
  layout,
  editor,
  placement,
  viewport,
  selectedBed
}: UseLayoutElementActionsParams) {
  const bedActions = useLocationBedActions({
    locationId,
    selectedBed,
    onDeselectBed: editor.deselectBed,
    onSelectBed: editor.selectBed
  });
  const handleFitToView = useLayoutFitToView(
    viewport,
    editor.placedBeds,
    editor.viewBox,
    selectedBed,
    editor.placedGreenhouses
  );
  const greenhouseCreation = useEditorGreenhouseCreation(
    locationId,
    editor,
    viewport,
    handleFitToView
  );

  const bedDuplication = useLayoutBedDuplication({
    locationId,
    layout,
    editor,
    placement,
    selectedBed,
    onFitToView: handleFitToView
  });

  const greenhouses = useGreenhouseManagement(locationId, layout, editor);

  return {
    bedActions,
    handleFitToView,
    greenhouseCreation,
    bedDuplication,
    greenhouses
  };
}
