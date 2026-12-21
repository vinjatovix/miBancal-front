import { useState, type JSX } from 'react';

import { greenhouseWriteBlockedReason } from '../../../../components/beds/layout/greenhouseActionItems';
import UnplacedBedsTray from '../../../../components/beds/layout/UnplacedBedsTray';
import PlantPlacementPalette from '../../../../components/beds/visualizer/PlantPlacementPalette';
import Button from '../../../../shared/components/Button/Button';
import Icon from '../../../../shared/components/Icon/Icon';
import { t } from '../../../../i18n/core/t';
import useMediaQuery from '../../../../shared/hooks/useMediaQuery';
import type { ResolvedBed } from '../../../../components/beds/layout/utils/layoutTypes';
import { sowingSurfacesFor } from '../hooks/sowingSurfaces';
import type { GreenhouseDialogOpeners } from '../hooks/useGreenhouseCanvasProps';
import type { LayoutEditor } from '../hooks/useLayoutEditor';
import type { useLayoutPlantPlacement } from '../hooks/useLayoutPlantPlacement';
import LayoutContextPanel, {
  type ContextPanelVariant
} from './LayoutContextPanel';
import type { LayoutViewSurfaces } from '../hooks/useLayoutViewSurfaces';
import SowingColumnSurfaces from './SowingColumnSurfaces';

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
  viewSurfaces
}: LocationLayoutContextPanelProps): JSX.Element {
  const isLandscape = useMediaQuery('(orientation: landscape)');
  const isMobileSheet = isMobile && !isLandscape;
  const [catalogDismissed, setCatalogDismissed] = useState(false);
  const surfaces = sowingSurfacesFor({ editor, placement, selectedBed });

  let panelVariant: ContextPanelVariant = 'none';
  let panelContent: JSX.Element | null = null;

  if (isPlanting) {
    panelVariant = 'palette';
    panelContent = (
      <>
        {!isMobile && (
          <SowingColumnSurfaces
            surfaces={surfaces}
            placement={placement}
            viewSurfaces={viewSurfaces}
          />
        )}
        <PlantPlacementPalette
          isOpen
          onClose={isMobile ? () => setCatalogDismissed(true) : undefined}
          onSelectPlant={(plant) => {
            placement.selectPalettePlant(plant);
            if (isMobile) {
              setCatalogDismissed(true);
            }
          }}
          onDragPlant={placement.dragPalettePlant}
          activePlacingPlantId={placement.activePlantId}
          onCancelPlacing={placement.cancelPalettePlant}
        />
      </>
    );
  } else if (
    editor.unplacedBeds.length > 0 ||
    editor.unplacedGreenhouses.length > 0
  ) {
    panelVariant = 'tray';
    panelContent = (
      <UnplacedBedsTray
        beds={editor.unplacedBeds}
        unplacedGreenhouses={editor.unplacedGreenhouses}
        mode={editor.mode}
        onPlace={editor.placeBed}
        onPlaceGreenhouse={onPlaceGreenhouse ?? editor.greenhouse.place}
        onEditGreenhouse={greenhouseDialogs?.openEdit}
        onDeleteGreenhouse={greenhouseDialogs?.openDelete}
        greenhouseWriteDisabledReason={greenhouseWriteBlockedReason(
          editor.dirty,
          editor.saving
        )}
        selectedId={editor.selectedId}
      />
    );
  }

  const suppressOnMobile = isMobile && panelVariant === 'tray';
  const catalogCollapsed = isMobile && isPlanting && catalogDismissed;
  const panelOpen =
    panelVariant !== 'none' && !suppressOnMobile && !catalogCollapsed;

  return (
    <>
      <LayoutContextPanel
        open={panelOpen}
        variant={panelVariant}
        isMobileSheet={isMobileSheet}
        onRequestClose={() => {
          if (isPlanting) {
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
      {catalogCollapsed && (
        <div className="layout-catalog-reopen">
          {placement.activePlantId && (
            <span className="layout-catalog-reopen__active">
              <span className="layout-catalog-reopen__active-name">
                {t('bed.placement.placing_active_short', {
                  name: placement.activePlantName ?? ''
                })}
              </span>
              <button
                type="button"
                className="layout-catalog-reopen__cancel"
                onClick={placement.cancelPalettePlant}
                aria-label={t('bed.placement.placing_cancel')}
              >
                <Icon name="close" decorative />
              </button>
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
