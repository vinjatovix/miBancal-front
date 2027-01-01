import type { ResolvedBed } from '../../../../components/beds/layout/utils/layoutTypes';
import type { useBedViewport } from '../../../../components/beds/visualizer/hooks/useBedViewport';
import type { LocationLayoutResponse } from '../../../../types/Location/LocationLayout';
import { usePlanLock } from './interaction/usePlanLock';
import { useEditorGreenhouseCreation } from './useGreenhouseCreation';
import { useGreenhouseManagement } from './useGreenhouseManagement';
import { useLayoutBedDuplication } from './useLayoutBedDuplication';
import type { LayoutEditor } from './useLayoutEditor';
import type { useLayoutFitToView } from './useLayoutFitToView';
import type { useLayoutPlantPlacement } from './useLayoutPlantPlacement';
import { useLocationBedActions } from './useLocationBedActions';

interface UseLayoutElementActionsParams {
  readonly locationId: string;
  readonly layout: LocationLayoutResponse;
  readonly editor: LayoutEditor;
  readonly placement: ReturnType<typeof useLayoutPlantPlacement>;
  readonly viewport: ReturnType<typeof useBedViewport>;
  readonly selectedBed: ResolvedBed | undefined;
  readonly onFitToView: ReturnType<typeof useLayoutFitToView>;
}

export function useLayoutElementActions({
  locationId,
  layout,
  editor,
  placement,
  viewport,
  selectedBed,
  onFitToView
}: UseLayoutElementActionsParams) {
  const isLocked = usePlanLock(placement.interaction);
  const bedActions = useLocationBedActions({
    locationId,
    selectedBed,
    onDeselectBed: editor.deselectBed,
    onSelectBed: editor.selectBed,
    isLocked
  });
  const greenhouseCreation = useEditorGreenhouseCreation(
    locationId,
    editor,
    viewport,
    onFitToView
  );

  const bedDuplication = useLayoutBedDuplication({
    locationId,
    layout,
    editor,
    placement,
    selectedBed,
    onFitToView
  });

  const greenhouses = useGreenhouseManagement(
    locationId,
    layout,
    editor,
    isLocked
  );

  return {
    bedActions,
    greenhouseCreation,
    bedDuplication,
    greenhouses
  };
}
