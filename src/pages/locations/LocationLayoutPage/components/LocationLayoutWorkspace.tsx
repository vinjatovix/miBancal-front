import type { JSX, ReactNode, RefObject } from 'react';

import BedCompassHud from '../../../../components/beds/layout/BedCompassHud';
import BedPlantLegend, {
  type BedPlantLegendProps
} from '../../../../components/beds/layout/BedPlantLegend';
import LayoutFloatingToolDock from '../../../../components/beds/layout/LayoutFloatingToolDock';
import LayoutPlanNotice, {
  type LayoutPlanNoticeContent
} from '../../../../components/beds/layout/LayoutPlanNotice';
import LayoutScaleBar from '../../../../components/beds/layout/LayoutScaleBar';
import { LAYOUT_MODES } from '../../../../components/beds/layout/utils/layoutTypes';
import type { LayersPopoverButtonProps } from '../../../../components/beds/visualizer/LayersPopoverButton';
import { isUnplacedStrokeInProgress } from '../hooks/interaction/interactionView';
import LayoutWorkspaceCanvas, {
  type LayoutWorkspaceCanvasProps
} from './LayoutWorkspaceCanvas';

export interface LocationLayoutWorkspaceProps extends LayoutWorkspaceCanvasProps {
  readonly canUndo?: boolean;
  readonly onUndo?: () => void;
  readonly canRedo?: boolean;
  readonly onRedo?: () => void;
  readonly onFitToView: () => void;
  readonly isFullscreen: boolean;
  readonly onToggleFullscreen: () => void;
  readonly layersProps: LayersPopoverButtonProps;
  readonly layersTriggerRef?: RefObject<HTMLButtonElement | null>;
  readonly planNotice?: LayoutPlanNoticeContent | null;
  readonly plantLegend?: BedPlantLegendProps | null;
  readonly canvasRef?: RefObject<HTMLDivElement | null>;
  readonly bottomBar?: ReactNode;
}

export default function LocationLayoutWorkspace({
  canUndo = false,
  onUndo,
  canRedo = false,
  onRedo,
  onFitToView,
  isFullscreen,
  onToggleFullscreen,
  layersProps,
  layersTriggerRef,
  planNotice = null,
  plantLegend = null,
  canvasRef,
  bottomBar,
  ...canvasProps
}: LocationLayoutWorkspaceProps): JSX.Element {
  const {
    interaction,
    editor,
    viewport,
    visibility,
    layout,
    isMobile = false,
    viewSurfaces
  } = canvasProps;
  const isPosition = editor.mode === LAYOUT_MODES.position;
  const isHistoryLocked =
    viewSurfaces?.transplant.isPlacing ||
    isUnplacedStrokeInProgress(interaction?.state);

  return (
    <>
      <div ref={canvasRef} className="location-layout-page__canvas">
        {!isMobile && (
          <LayoutFloatingToolDock
            onZoomIn={viewport.zoomIn}
            onZoomOut={viewport.zoomOut}
            onFitToScreen={onFitToView}
            canUndo={canUndo && !isHistoryLocked}
            onUndo={onUndo ?? (() => undefined)}
            canRedo={canRedo && !isHistoryLocked}
            onRedo={onRedo ?? (() => undefined)}
            isFullscreen={isFullscreen}
            onToggleFullscreen={onToggleFullscreen}
            layersProps={layersProps}
            layersTriggerRef={layersTriggerRef}
          />
        )}
        <LayoutWorkspaceCanvas {...canvasProps} />
        <LayoutScaleBar viewBox={editor.viewBox} zoom={viewport.zoom} />
        {plantLegend && <BedPlantLegend {...plantLegend} />}
        <LayoutPlanNotice content={planNotice} />
        <div className="location-layout-page__hud">
          <BedCompassHud
            locationName={layout.location.name}
            northAngle={visibility.effectiveNorthAngle}
            bedAzimuth={visibility.bedAzimuth}
            mode={isPosition ? LAYOUT_MODES.position : LAYOUT_MODES.read}
            isBedRotating={visibility.isBedRotating}
            onBedRotationStart={visibility.handleBedRotationStart}
            onBedRotationEnd={visibility.handleBedRotationEnd}
            onBedRotationChange={visibility.handleBedRotationChange}
            onNorthAngleChange={visibility.setCalibratedNorth}
            onSaveNorthAngle={visibility.handleSaveNorth}
            isSavingNorth={visibility.isSavingNorth}
          />
        </div>
      </div>
      {bottomBar}
    </>
  );
}
