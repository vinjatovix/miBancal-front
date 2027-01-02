import type { JSX } from 'react';

import { greenhouseWriteBlockedReason } from '../../../../components/beds/layout/greenhouseActionItems';
import UnplacedBedsTray from '../../../../components/beds/layout/UnplacedBedsTray';
import { LAYOUT_MODES } from '../../../../components/beds/layout/utils/layoutTypes';
import LayersSwitches from '../../../../components/beds/visualizer/LayersSwitches';
import type { LayersPopoverButtonProps } from '../../../../components/beds/visualizer/LayersPopoverButton';
import PlantPlacementPalette from '../../../../components/beds/visualizer/PlantPlacementPalette';
import { t } from '../../../../i18n/core/t';
import '../../../../i18n/messages/touchPlan';
import LockableActionButton from '../../../../shared/components/LockableButton/LockableActionButton';
import { isCatalogLocked } from '../hooks/interaction/interactionView';
import { isPlanLocked } from '../hooks/interaction/planSaving';
import { TOUCH_SHEETS, type TouchSheet } from '../hooks/touch/touchSheets';
import type { TouchPlan } from '../hooks/touch/useTouchPlan';
import type { GreenhouseDialogOpeners } from '../hooks/useGreenhouseCanvasProps';
import type { LayoutEditor } from '../hooks/useLayoutEditor';
import type { useLayoutPlantPlacement } from '../hooks/useLayoutPlantPlacement';
import type { LayoutViewSurfaces } from '../hooks/useLayoutViewSurfaces';
import {
  CONTEXT_PANEL_VARIANTS,
  type ContextPanelVariant
} from './contextPanelVariants';
import LayoutContextPanel from './LayoutContextPanel';
import NewCropSheet from './NewCropSheet';
import TouchHelpSheet from './TouchHelpSheet';
import TouchSelectionSheet from './TouchSelectionSheet';
import UnplacedCropsPanelContainer from './UnplacedCropsPanelContainer';

import './touchPlan.css';

export interface TouchSheetPanelProps {
  readonly touch: TouchPlan;
  readonly editor: LayoutEditor;
  readonly placement: ReturnType<typeof useLayoutPlantPlacement>;
  readonly viewSurfaces: LayoutViewSurfaces;
  readonly greenhouseDialogs?: GreenhouseDialogOpeners;
  readonly layersProps: LayersPopoverButtonProps;
}

const SHEET_VARIANTS: Record<TouchSheet, ContextPanelVariant> = {
  [TOUCH_SHEETS.catalog]: CONTEXT_PANEL_VARIANTS.palette,
  [TOUCH_SHEETS.newCrop]: CONTEXT_PANEL_VARIANTS.newCrop,
  [TOUCH_SHEETS.unplacedCrops]: CONTEXT_PANEL_VARIANTS.unplacedCrops,
  [TOUCH_SHEETS.unplacedItems]: CONTEXT_PANEL_VARIANTS.tray,
  [TOUCH_SHEETS.layers]: CONTEXT_PANEL_VARIANTS.layers,
  [TOUCH_SHEETS.help]: CONTEXT_PANEL_VARIANTS.help,
  [TOUCH_SHEETS.selectionActions]: CONTEXT_PANEL_VARIANTS.selectionActions
};

function CatalogSheet({
  touch,
  placement
}: Pick<TouchSheetPanelProps, 'touch' | 'placement'>): JSX.Element {
  return (
    <PlantPlacementPalette
      isOpen
      onClose={touch.dismissSheet}
      onSelectPlant={(plant) => {
        placement.selectPalettePlant(plant);
        touch.openSheet(TOUCH_SHEETS.newCrop);
      }}
      onDragPlant={placement.dragPalettePlant}
      onDragEnd={placement.endPaletteDrag}
      disabled={isCatalogLocked(placement.interaction?.state)}
      activePlacingPlantId={placement.activePlantId}
      onCancelPlacing={placement.cancelPalettePlant}
    />
  );
}

function UnplacedCropsSheet({
  touch,
  placement,
  viewSurfaces
}: Pick<
  TouchSheetPanelProps,
  'touch' | 'placement' | 'viewSurfaces'
>): JSX.Element {
  const { marked } = touch.placing;
  return (
    <>
      <UnplacedCropsPanelContainer
        placement={placement}
        surfaces={viewSurfaces}
        showsHint={false}
      />
      <div className="touch-plan-sheet__place">
        <LockableActionButton
          variant="primary"
          disabled={marked === null}
          onClick={touch.closeSheet}
        >
          {marked
            ? t('touchPlan.placing.start', {
                count: String(marked.count),
                bed: marked.bedName
              })
            : t('touchPlan.placing.start_empty')}
        </LockableActionButton>
      </div>
    </>
  );
}

function UnplacedItemsSheet({
  touch,
  editor,
  placement,
  greenhouseDialogs
}: Pick<
  TouchSheetPanelProps,
  'touch' | 'editor' | 'placement' | 'greenhouseDialogs'
>): JSX.Element {
  const closingFirst = (action?: (id: string) => void) =>
    action &&
    ((id: string) => {
      touch.closeSheet();
      action(id);
    });
  return (
    <UnplacedBedsTray
      beds={editor.unplacedBeds}
      unplacedGreenhouses={editor.unplacedGreenhouses}
      mode={LAYOUT_MODES.position}
      onPlace={touch.tray.placeBed}
      onPlaceGreenhouse={touch.tray.placeGreenhouse}
      onEditGreenhouse={closingFirst(greenhouseDialogs?.openEdit)}
      onDeleteGreenhouse={closingFirst(greenhouseDialogs?.openDelete)}
      greenhouseWriteDisabledReason={greenhouseWriteBlockedReason(
        editor.dirty,
        isPlanLocked(placement.interaction?.state)
      )}
      selectedId={editor.selectedId}
    />
  );
}

function sheetContent(
  sheet: TouchSheet,
  {
    touch,
    editor,
    placement,
    viewSurfaces,
    greenhouseDialogs,
    layersProps
  }: TouchSheetPanelProps
): JSX.Element | null {
  switch (sheet) {
    case TOUCH_SHEETS.catalog:
      return <CatalogSheet touch={touch} placement={placement} />;
    case TOUCH_SHEETS.newCrop:
      return (
        <NewCropSheet
          placement={placement}
          showsSeeds={touch.sowsHoles}
          onChangePlant={touch.changePlant}
          onPlace={touch.closeSheet}
        />
      );
    case TOUCH_SHEETS.unplacedCrops:
      return (
        <UnplacedCropsSheet
          touch={touch}
          placement={placement}
          viewSurfaces={viewSurfaces}
        />
      );
    case TOUCH_SHEETS.unplacedItems:
      return (
        <UnplacedItemsSheet
          touch={touch}
          editor={editor}
          placement={placement}
          greenhouseDialogs={greenhouseDialogs}
        />
      );
    case TOUCH_SHEETS.layers:
      return (
        <>
          <h2 className="touch-plan-sheet__title">
            {t('bed.layout.layers_popover_title')}
          </h2>
          <LayersSwitches {...layersProps} />
        </>
      );
    case TOUCH_SHEETS.help:
      return (
        <TouchHelpSheet
          context={{
            mode: editor.mode,
            isPlacing: touch.isPlacing,
            hasPatterns: touch.allowsPatterns,
            hasUndo: touch.isPlacing
              ? !viewSurfaces.transplant.isPlacing
              : touch.surfaces.offersSave
          }}
        />
      );
    case TOUCH_SHEETS.selectionActions:
      return (
        touch.selection && (
          <TouchSelectionSheet
            selection={touch.selection}
            onLeave={touch.leaveSelectionSheet}
          />
        )
      );
  }
}

export default function TouchSheetPanel({
  touch,
  editor,
  placement,
  viewSurfaces,
  greenhouseDialogs,
  layersProps
}: TouchSheetPanelProps): JSX.Element | null {
  const { sheet, dismissSheet } = touch;
  if (sheet === null) return null;
  return (
    <LayoutContextPanel
      key={sheet}
      open
      isMobileSheet
      variant={SHEET_VARIANTS[sheet]}
      onRequestClose={dismissSheet}
    >
      {sheetContent(sheet, {
        touch,
        editor,
        placement,
        viewSurfaces,
        greenhouseDialogs,
        layersProps
      })}
    </LayoutContextPanel>
  );
}
