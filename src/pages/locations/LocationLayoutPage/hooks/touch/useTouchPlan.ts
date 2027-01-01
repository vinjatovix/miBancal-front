import { useMemo, type RefObject } from 'react';

import type { LayoutMode } from '../../../../../components/beds/layout/utils/layoutTypes';
import type { BedViewportState } from '../../../../../components/beds/visualizer/hooks/useBedViewport';
import type { CropDetailsView } from '../cropDetails/cropDetailsView';
import type { LayoutEditor } from '../useLayoutEditor';
import type { useLayoutPlantPlacement } from '../useLayoutPlantPlacement';
import type { LayoutViewSurfaces } from '../useLayoutViewSurfaces';
import { unplacedTotal } from '../unplacedGroups';
import { TOUCH_SHEETS, type TouchSheet } from './touchSheets';
import {
  isSheetOffered,
  touchSurfacesFor,
  type TouchSurfaces
} from './touchSurfaces';
import { useFramePlacingBed } from './useFramePlacingBed';
import { usePlacingBatch, type PlacingBatchControls } from './usePlacingBatch';
import type { TouchSelection } from './useTouchSelection';
import type { TouchSheetControls } from './useTouchSheet';
import { useTouchTray, type TouchTray } from './useTouchTray';

export interface UseTouchPlanParams {
  readonly isMobile: boolean;
  readonly sheet: TouchSheetControls;
  readonly editor: LayoutEditor;
  readonly placement: ReturnType<typeof useLayoutPlantPlacement>;
  readonly viewSurfaces: LayoutViewSurfaces;
  readonly viewport: BedViewportState;
  readonly canvasRef: RefObject<HTMLElement | null>;
  readonly isFullscreen: boolean;
  readonly isDirty: boolean;
  readonly selection: TouchSelection | null;
  readonly cropCard: Pick<CropDetailsView, 'panel' | 'closePanelThen'>;
  readonly changeMode: (mode: LayoutMode) => void;
  readonly placeGreenhouse: (id: string) => void;
  readonly onFitToView: (ids?: readonly string[]) => void;
}

export interface TouchPlan {
  readonly surfaces: TouchSurfaces;
  readonly sheet: TouchSheet | null;
  readonly selection: TouchSelection | null;
  readonly openerOf: TouchSheetControls['openerOf'];
  readonly openSheet: (sheet: TouchSheet) => void;
  readonly closeSheet: () => void;
  readonly dismissSheet: () => void;
  readonly leaveSelectionSheet: () => void;
  readonly placing: PlacingBatchControls;
  readonly tray: TouchTray;
}

export function useTouchPlan({
  isMobile,
  sheet,
  editor,
  placement,
  viewSurfaces,
  viewport,
  canvasRef,
  isFullscreen,
  isDirty,
  selection,
  cropCard,
  changeMode,
  placeGreenhouse,
  onFitToView
}: UseTouchPlanParams): TouchPlan | null {
  const placing = usePlacingBatch({
    beds: editor.placedBeds,
    placement,
    isReadyToPlace:
      isMobile &&
      viewSurfaces.unplacedStroke.isActive &&
      sheet.current !== TOUCH_SHEETS.unplacedCrops,
    onFinish: () => sheet.closeTowards(TOUCH_SHEETS.unplacedCrops)
  });
  useFramePlacingBed({
    bedId: placing.view?.bedId ?? null,
    beds: editor.placedBeds,
    viewBox: editor.viewBox,
    viewport,
    canvasRef,
    isFullscreen
  });
  const tray = useTouchTray({
    editor,
    changeMode,
    placeGreenhouse,
    onFitToView,
    onPlace: sheet.close
  });

  const isPlacing = placing.view !== null;
  const hasSelection = selection !== null;
  const surfaces = useMemo(
    () =>
      touchSurfacesFor({
        mode: editor.mode,
        isPlacing,
        isTransplantPlacing: viewSurfaces.transplant.isPlacing,
        hasSelection,
        unplacedCropCount: unplacedTotal(viewSurfaces.unplacedGroups),
        unplacedItemCount:
          editor.unplacedBeds.length + editor.unplacedGreenhouses.length,
        isDirty
      }),
    [
      editor.mode,
      isPlacing,
      hasSelection,
      viewSurfaces.transplant.isPlacing,
      viewSurfaces.unplacedGroups,
      editor.unplacedBeds,
      editor.unplacedGreenhouses,
      isDirty
    ]
  );

  if (!isMobile) return null;

  const current =
    sheet.current && isSheetOffered(sheet.current, surfaces)
      ? sheet.current
      : null;
  if (sheet.current === TOUCH_SHEETS.selectionActions && !current) {
    sheet.close();
  }

  return {
    surfaces,
    sheet: current,
    selection,
    openerOf: sheet.openerOf,
    openSheet: (next) => {
      if (cropCard.panel.isOpen) {
        cropCard.closePanelThen(() => sheet.open(next));
      } else sheet.open(next);
    },
    closeSheet: sheet.close,
    dismissSheet: () => {
      if (placement.selectedUnplacedCrops.length > 0) {
        placement.clearSelection();
      }
      if (current) sheet.closeTowards(current);
    },
    leaveSelectionSheet: () =>
      sheet.closeAtOpener(TOUCH_SHEETS.selectionActions),
    placing,
    tray
  };
}
