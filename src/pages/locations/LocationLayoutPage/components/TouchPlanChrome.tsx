import type { JSX } from 'react';

import type { BedViewportState } from '../../../../components/beds/visualizer/hooks/useBedViewport';
import { LAYOUT_MODES } from '../../../../components/beds/layout/utils/layoutTypes';
import {
  isPatternLocked,
  isUnplacedStrokeInProgress
} from '../hooks/interaction/interactionView';
import type { WorkspaceActionProps } from '../hooks/layoutWorkspaceActions';
import { TOUCH_SHEETS } from '../hooks/touch/touchSheets';
import { TOUCH_BARS } from '../hooks/touch/touchSurfaces';
import type { TouchPlan } from '../hooks/touch/useTouchPlan';
import { isPlanLocked } from '../hooks/interaction/planSaving';
import { patternControlOf } from '../hooks/patternControl';
import type { LayoutEditor } from '../hooks/useLayoutEditor';
import type { LayoutTransplant } from '../hooks/useLayoutTransplant';
import type { useLayoutPlantPlacement } from '../hooks/useLayoutPlantPlacement';
import TouchBottomBar from './TouchBottomBar';
import TouchHelpButton from './TouchHelpButton';
import TouchMoreMenu from './TouchMoreMenu';
import TouchPlacingTools from './TouchPlacingTools';
import type { TouchPlantRowProps } from './TouchPlantRow';
import TouchSelectionBar from './TouchSelectionBar';

interface TouchFullscreen {
  readonly isFullscreen: boolean;
  readonly toggleFullscreen: () => void;
}

interface TouchChromeProps {
  readonly touch: TouchPlan;
  readonly editor: LayoutEditor;
  readonly placement: ReturnType<typeof useLayoutPlantPlacement>;
  readonly actions: WorkspaceActionProps;
  readonly fullscreen: TouchFullscreen;
}

export interface TouchPlanMenuProps extends Omit<
  TouchChromeProps,
  'placement'
> {
  readonly viewport: Pick<BedViewportState, 'zoomIn' | 'zoomOut'>;
  readonly onFitToView: () => void;
  readonly onExportPdf: () => void;
}

export function TouchPlanMenu({
  touch,
  editor,
  actions,
  fullscreen,
  viewport,
  onFitToView,
  onExportPdf
}: TouchPlanMenuProps): JSX.Element {
  const isPosition = editor.mode === LAYOUT_MODES.position;
  const isDirty = touch.surfaces.offersSave && !actions.saving;
  return (
    <TouchMoreMenu
      openerRef={touch.openerOf(TOUCH_SHEETS.layers)}
      onDiscard={isDirty ? actions.onDiscard : undefined}
      onRedo={
        actions.canRedo && !touch.surfaces.locksHistory
          ? actions.onRedo
          : undefined
      }
      onZoomIn={viewport.zoomIn}
      onZoomOut={viewport.zoomOut}
      onFitToView={onFitToView}
      onOpenLayers={() => touch.openSheet(TOUCH_SHEETS.layers)}
      isFullscreen={fullscreen.isFullscreen}
      onToggleFullscreen={fullscreen.toggleFullscreen}
      gridSnap={
        isPosition
          ? { isOn: editor.gridSnapEnabled, onToggle: editor.toggleGridSnap }
          : undefined
      }
      neighborSnap={
        isPosition
          ? {
              isOn: editor.neighborSnapEnabled,
              onToggle: editor.toggleNeighborSnap
            }
          : undefined
      }
      onExportPdf={editor.placedBeds.length > 0 ? onExportPdf : undefined}
    />
  );
}

export interface TouchPlanBottomProps extends TouchChromeProps {
  readonly transplant: LayoutTransplant;
  readonly plants: TouchPlantRowProps | null;
}

export function TouchPlanBottom({
  touch,
  editor,
  placement,
  actions,
  fullscreen,
  transplant,
  plants
}: TouchPlanBottomProps): JSX.Element | null {
  const { surfaces, placing, sowing } = touch;
  if (touch.isPlacing) {
    const state = placement.interaction?.state;
    const pattern = patternControlOf(placement, transplant);
    const placed = placing.view?.placed ?? sowing.view?.placed ?? 0;
    return (
      <TouchPlacingTools
        helpButton={<TouchHelpButton touch={touch} />}
        pattern={
          touch.allowsPatterns
            ? {
                active: pattern.active,
                isLocked: isPlanLocked(state) || isPatternLocked(state),
                onChoose: pattern.choose
              }
            : null
        }
        undo={
          transplant.isPlacing
            ? null
            : {
                isEnabled:
                  placed > 0 &&
                  actions.canUndo &&
                  !isUnplacedStrokeInProgress(state),
                onUndo: actions.onUndo
              }
        }
        isFullscreen={fullscreen.isFullscreen}
        onToggleFullscreen={fullscreen.toggleFullscreen}
      />
    );
  }
  if (surfaces.bottomBar === TOUCH_BARS.none) return null;
  const barRef = transplant.selectionBarRef;
  const pendingCount =
    editor.mode === LAYOUT_MODES.plants ? placement.pendingCount : 0;
  if (touch.selection && surfaces.bottomBar === TOUCH_BARS.selection) {
    return (
      <TouchSelectionBar
        selection={touch.selection}
        touch={touch}
        workspaceActions={actions}
        pendingCount={pendingCount}
        barRef={barRef}
        plants={plants}
      />
    );
  }
  return (
    <TouchBottomBar
      touch={touch}
      actions={actions}
      pendingCount={pendingCount}
      barRef={barRef}
    />
  );
}
