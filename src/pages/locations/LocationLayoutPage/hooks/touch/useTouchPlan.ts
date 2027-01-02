import { useMemo, type RefObject } from 'react';

import type { LayoutMode } from '../../../../../components/beds/layout/utils/layoutTypes';
import type { BedViewportState } from '../../../../../components/beds/visualizer/hooks/useBedViewport';
import { plantingRulesFor } from '../../../../../shared/utils/bedPlantingRules';
import { SEEDBED_TYPE } from '../../../../../types/Bed/Bed';
import type { CropDetailsView } from '../cropDetails/cropDetailsView';
import { resolveActiveBed } from '../sowingSurfaces';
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
import { useTouchSowing, type TouchSowing } from './useTouchSowing';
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
  readonly sowing: TouchSowing;
  readonly isPlacing: boolean;
  readonly changePlant: () => void;
  readonly sowsHoles: boolean;
  readonly allowsPatterns: boolean;
  readonly tray: TouchTray;
}

interface PlacingBedIds {
  readonly batch: string | undefined;
  readonly transplant: string | undefined;
  readonly sowing: string | undefined;
}

function placingBedIdOf(ids: PlacingBedIds): string | null {
  return ids.batch ?? ids.transplant ?? ids.sowing ?? null;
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
  const { transplant } = viewSurfaces;
  const activeBed = resolveActiveBed(editor.placedBeds, editor.selectedId);
  const sowing = useTouchSowing({
    placement,
    activeBed,
    isReadyToSow:
      isMobile &&
      sheet.current !== TOUCH_SHEETS.newCrop &&
      sheet.current !== TOUCH_SHEETS.catalog,
    onFinish: () => sheet.closeTowards(TOUCH_SHEETS.catalog)
  });
  const placingBedId = placingBedIdOf({
    batch: placing.view?.bedId,
    transplant: transplant.isPlacing
      ? transplant.draft?.destination?.id
      : undefined,
    sowing: sowing.view ? activeBed?.id : undefined
  });
  useFramePlacingBed({
    bedId: isMobile ? placingBedId : null,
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

  const placingBed = editor.placedBeds.find(({ id }) => id === placingBedId);
  const isPlacing =
    placing.view !== null || sowing.view !== null || transplant.isPlacing;
  const hasPlant = placement.activePlantId !== null;
  const hasSelection = selection !== null;
  const surfaces = useMemo(
    () =>
      touchSurfacesFor({
        mode: editor.mode,
        isPlacing,
        hasSelection,
        hasPlant,
        unplacedCropCount: unplacedTotal(viewSurfaces.unplacedGroups),
        unplacedItemCount:
          editor.unplacedBeds.length + editor.unplacedGreenhouses.length,
        isDirty
      }),
    [
      editor.mode,
      isPlacing,
      hasSelection,
      hasPlant,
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
  if (sheet.current && !current) sheet.close();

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
      if (current === TOUCH_SHEETS.help) {
        sheet.closeTowards(current);
        return;
      }
      if (current === TOUCH_SHEETS.newCrop) {
        placement.cancelPalettePlant();
        sheet.closeTowards(TOUCH_SHEETS.catalog);
        return;
      }
      if (placement.selectedUnplacedCrops.length > 0) {
        placement.clearSelection();
      }
      if (current) sheet.closeTowards(current);
    },
    leaveSelectionSheet: () =>
      sheet.closeAtOpener(TOUCH_SHEETS.selectionActions),
    placing,
    sowing,
    isPlacing,
    allowsPatterns:
      placingBed !== undefined &&
      plantingRulesFor(placingBed.bedType).allowsBrushPatterns,
    sowsHoles: activeBed?.bedType === SEEDBED_TYPE,
    changePlant: () => {
      placement.cancelPalettePlant();
      sheet.open(TOUCH_SHEETS.catalog);
    },
    tray
  };
}
