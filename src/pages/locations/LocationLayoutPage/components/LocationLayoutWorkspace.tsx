import type { JSX } from 'react';

import BedCompassHud from '../../../../components/beds/layout/BedCompassHud';
import LayoutFloatingToolDock from '../../../../components/beds/layout/LayoutFloatingToolDock';
import LayoutSaveBar from '../../../../components/beds/layout/LayoutSaveBar';
import LayoutScaleBar from '../../../../components/beds/layout/LayoutScaleBar';
import { LAYOUT_MODES } from '../../../../components/beds/layout/utils/layoutTypes';
import type { LayersPopoverButtonProps } from '../../../../components/beds/visualizer/LayersPopoverButton';
import { isUnplacedStrokeInProgress } from '../hooks/interaction/interactionView';
import LayoutWorkspaceCanvas, {
  type LayoutWorkspaceCanvasProps
} from './LayoutWorkspaceCanvas';

export interface LocationLayoutWorkspaceProps extends LayoutWorkspaceCanvasProps {
  readonly dirty?: boolean;
  readonly saving?: boolean;
  readonly onSave?: () => void;
  readonly onDiscard?: () => void;
  readonly canUndo?: boolean;
  readonly onUndo?: () => void;
  readonly canRedo?: boolean;
  readonly onRedo?: () => void;
  readonly onFitToView: () => void;
  readonly isFullscreen: boolean;
  readonly onToggleFullscreen: () => void;
  readonly layersProps: LayersPopoverButtonProps;
}

export default function LocationLayoutWorkspace({
  dirty = false,
  saving = false,
  onSave,
  onDiscard,
  canUndo = false,
  onUndo,
  canRedo = false,
  onRedo,
  onFitToView,
  isFullscreen,
  onToggleFullscreen,
  layersProps,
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
  const isRead = editor.mode === LAYOUT_MODES.read;
  const isHistoryLocked =
    viewSurfaces?.transplant.isPlacing ||
    isUnplacedStrokeInProgress(interaction?.state);

  return (
    <>
      <div className="location-layout-page__canvas">
        <LayoutFloatingToolDock
          className={
            isMobile && !isRead
              ? 'layout-floating-tool-dock--stacked'
              : undefined
          }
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
        />
        <LayoutWorkspaceCanvas {...canvasProps} />
        <LayoutScaleBar viewBox={editor.viewBox} zoom={viewport.zoom} />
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
      {isMobile && !isRead && (
        <div className="location-layout-page__mobile-actions">
          <LayoutSaveBar
            dirty={dirty}
            saving={saving}
            onSave={onSave ?? (() => undefined)}
            onDiscard={onDiscard ?? (() => undefined)}
          />
        </div>
      )}
    </>
  );
}
