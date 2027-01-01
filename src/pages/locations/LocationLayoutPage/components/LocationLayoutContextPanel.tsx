import { useState, type JSX } from 'react';

import { LAYOUT_MODES } from '../../../../components/beds/layout/utils/layoutTypes';
import { greenhouseWriteBlockedReason } from '../../../../components/beds/layout/greenhouseActionItems';
import UnplacedBedsTray from '../../../../components/beds/layout/UnplacedBedsTray';
import Button from '../../../../shared/components/Button/Button';
import LockableButton from '../../../../shared/components/LockableButton/LockableButton';
import Icon from '../../../../shared/components/Icon/Icon';
import { t } from '../../../../i18n/core/t';
import useMediaQuery from '../../../../shared/hooks/useMediaQuery';
import type { ResolvedBed } from '../../../../components/beds/layout/utils/layoutTypes';
import {
  isCatalogLocked,
  isGestureInProgress
} from '../hooks/interaction/interactionView';
import { planFieldLock } from '../hooks/interaction/planFieldLock';
import { isPlanLocked } from '../hooks/interaction/planSaving';
import { sowingSurfacesFor } from '../hooks/sowingSurfaces';
import type { GreenhouseDialogOpeners } from '../hooks/useGreenhouseCanvasProps';
import type { LayoutEditor } from '../hooks/useLayoutEditor';
import type { useLayoutPlantPlacement } from '../hooks/useLayoutPlantPlacement';
import {
  CONTEXT_PANEL_VARIANTS,
  type ContextPanelVariant
} from './contextPanelVariants';
import type { CropDetailsView } from '../hooks/cropDetails/cropDetailsView';
import CropDetailsCardContainer from './CropDetailsCardContainer';
import LayoutContextPanel from './LayoutContextPanel';
import type { LayoutViewSurfaces } from '../hooks/useLayoutViewSurfaces';
import type { TouchTray } from '../hooks/useTouchTray';
import PlantingPanelContent from './PlantingPanelContent';
import UnplacedTrayButton from './UnplacedTrayButton';

export interface LocationLayoutContextPanelProps {
  readonly isPlanting: boolean;
  readonly isPosition: boolean;
  readonly selectedBed?: ResolvedBed;
  readonly editor: LayoutEditor;
  readonly placement: ReturnType<typeof useLayoutPlantPlacement>;
  readonly isMobile?: boolean;
  readonly onPlaceGreenhouse?: (id: string) => void;
  readonly greenhouseDialogs?: GreenhouseDialogOpeners;
  readonly viewSurfaces?: LayoutViewSurfaces;
  readonly cropDetails?: CropDetailsView;
  readonly touchTray?: TouchTray;
}

export default function LocationLayoutContextPanel({
  isPlanting,
  isPosition,
  selectedBed,
  editor,
  placement,
  isMobile = false,
  onPlaceGreenhouse,
  greenhouseDialogs,
  viewSurfaces,
  cropDetails,
  touchTray
}: LocationLayoutContextPanelProps): JSX.Element {
  const isLandscape = useMediaQuery('(orientation: landscape)');
  const isMobileSheet = isMobile && !isLandscape;
  const [catalogDismissed, setCatalogDismissed] = useState(false);
  const catalogLocked = isCatalogLocked(placement.interaction?.state);
  const isLocked = isPlanLocked(placement.interaction?.state);
  const isGestureActive = isGestureInProgress(placement.interaction?.state);
  const surfaces = sowingSurfacesFor({ editor, placement, selectedBed });

  const sheetTray = isMobile ? touchTray : undefined;
  const closingTray = (action?: (id: string) => void) =>
    sheetTray && action
      ? (id: string) => {
          sheetTray.close();
          action(id);
        }
      : action;

  let panelVariant: ContextPanelVariant = CONTEXT_PANEL_VARIANTS.none;
  let panelContent: JSX.Element | null = null;

  const detailsPanel = cropDetails?.panel;
  if (isPlanting && cropDetails && detailsPanel?.isOpen) {
    panelVariant = CONTEXT_PANEL_VARIANTS.cropDetails;
    panelContent = (
      <CropDetailsCardContainer
        details={placement.cropDetails}
        form={cropDetails.form}
        planLock={planFieldLock(placement.interaction?.state)}
        hasUnsavedChanges={placement.hasChanges}
        nameOfBed={editor.nameOf}
        onUndo={placement.undo}
        onClose={detailsPanel.close}
      />
    );
  } else if (isPlanting) {
    panelVariant = CONTEXT_PANEL_VARIANTS.palette;
    panelContent = (
      <PlantingPanelContent
        surfaces={surfaces}
        placement={placement}
        viewSurfaces={viewSurfaces}
        cropDetails={cropDetails}
        nameOfBed={editor.nameOf}
        isMobile={isMobile}
        onDismiss={() => setCatalogDismissed(true)}
      />
    );
  } else if (
    editor.unplacedBeds.length > 0 ||
    editor.unplacedGreenhouses.length > 0
  ) {
    panelVariant = CONTEXT_PANEL_VARIANTS.tray;
    panelContent = (
      <UnplacedBedsTray
        beds={editor.unplacedBeds}
        unplacedGreenhouses={editor.unplacedGreenhouses}
        mode={sheetTray ? LAYOUT_MODES.position : editor.mode}
        onPlace={sheetTray?.placeBed ?? editor.placeBed}
        onPlaceGreenhouse={
          sheetTray?.placeGreenhouse ??
          onPlaceGreenhouse ??
          editor.greenhouse.place
        }
        onEditGreenhouse={closingTray(greenhouseDialogs?.openEdit)}
        onDeleteGreenhouse={closingTray(greenhouseDialogs?.openDelete)}
        greenhouseWriteDisabledReason={greenhouseWriteBlockedReason(
          editor.dirty,
          isLocked
        )}
        selectedId={editor.selectedId}
      />
    );
  }

  const isTouchTray = isMobile && panelVariant === CONTEXT_PANEL_VARIANTS.tray;
  const trayCollapsed = isTouchTray && !sheetTray?.isOpen;
  const catalogCollapsed =
    isMobile &&
    panelVariant === CONTEXT_PANEL_VARIANTS.palette &&
    catalogDismissed;
  const panelOpen =
    panelVariant !== CONTEXT_PANEL_VARIANTS.none &&
    !trayCollapsed &&
    !catalogCollapsed;

  return (
    <>
      <LayoutContextPanel
        open={panelOpen}
        variant={panelVariant}
        isMobileSheet={isMobileSheet || isTouchTray}
        closesOnEscape={isMobile && !isGestureActive}
        onRequestClose={() => {
          if (isTouchTray) {
            sheetTray?.dismiss();
          } else if (detailsPanel?.isOpen) {
            detailsPanel.close();
          } else if (isPlanting) {
            if (isMobile) {
              setCatalogDismissed(true);
              return;
            }
            placement.cancelPalettePlant();
          } else if (isPosition && selectedBed) editor.deselectBed();
        }}
      >
        {panelContent}
      </LayoutContextPanel>
      {trayCollapsed && sheetTray && (
        <UnplacedTrayButton
          count={editor.unplacedBeds.length + editor.unplacedGreenhouses.length}
          takesFocus={sheetTray.wasDismissed}
          onOpen={sheetTray.open}
        />
      )}
      {catalogCollapsed && (
        <div className="layout-catalog-reopen">
          {placement.activePlantId && (
            <span className="layout-catalog-reopen__active">
              <span className="layout-catalog-reopen__active-name">
                {t('bed.placement.placing_active_short', {
                  name: placement.activePlantName ?? ''
                })}
              </span>
              <LockableButton
                className="layout-catalog-reopen__cancel"
                disabled={catalogLocked}
                onClick={placement.cancelPalettePlant}
                aria-label={t('bed.placement.placing_cancel')}
              >
                <Icon name="close" decorative />
              </LockableButton>
            </span>
          )}
          <Button
            variant="primary"
            size="sm"
            icon="seedling"
            aria-label={t('bed.placement.palette_title')}
            onClick={() => setCatalogDismissed(false)}
          />
        </div>
      )}
    </>
  );
}
