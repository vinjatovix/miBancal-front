import type { JSX, Ref } from 'react';

import type { BedViewportState } from '../../../../components/beds/visualizer/hooks/useBedViewport';
import { LAYOUT_MODES } from '../../../../components/beds/layout/utils/layoutTypes';
import { plantingRulesFor } from '../../../../shared/utils/bedPlantingRules';
import {
  isCatalogLocked,
  isPatternLocked,
  isUnplacedStrokeInProgress
} from '../hooks/interaction/interactionView';
import type { WorkspaceActionProps } from '../hooks/layoutWorkspaceActions';
import { TOUCH_SHEETS } from '../hooks/touch/touchSheets';
import { TOUCH_BARS } from '../hooks/touch/touchSurfaces';
import type { TouchPlan } from '../hooks/touch/useTouchPlan';
import type { LayoutEditor } from '../hooks/useLayoutEditor';
import type { useLayoutPlantPlacement } from '../hooks/useLayoutPlantPlacement';
import TouchBottomBar from './TouchBottomBar';
import TouchMoreMenu from './TouchMoreMenu';
import TouchPlacingTools from './TouchPlacingTools';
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
  readonly barRef: Ref<HTMLDivElement>;
}

export interface TouchPlanMenuProps extends Omit<
  TouchChromeProps,
  'placement' | 'barRef'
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

export function TouchPlanBottom({
  touch,
  editor,
  placement,
  actions,
  fullscreen,
  barRef
}: TouchChromeProps): JSX.Element | null {
  const { surfaces, placing } = touch;
  const state = placement.interaction?.state;
  if (placing.view) {
    const { bedId, placed } = placing.view;
    const bed = editor.placedBeds.find(({ id }) => id === bedId);
    const hasPatterns = plantingRulesFor(
      bed?.bedType ?? null
    ).allowsBrushPatterns;
    return (
      <TouchPlacingTools
        pattern={
          hasPatterns
            ? {
                active: placement.brushPattern,
                isLocked: isPatternLocked(state),
                onChoose: placement.setBrushPattern
              }
            : null
        }
        canUndo={
          placed > 0 && actions.canUndo && !isUnplacedStrokeInProgress(state)
        }
        onUndo={actions.onUndo}
        isFullscreen={fullscreen.isFullscreen}
        onToggleFullscreen={fullscreen.toggleFullscreen}
      />
    );
  }
  if (surfaces.bottomBar === TOUCH_BARS.none) return null;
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
      />
    );
  }
  return (
    <TouchBottomBar
      touch={touch}
      actions={actions}
      pendingCount={pendingCount}
      barRef={barRef}
      activePlant={
        placement.activePlantId
          ? {
              name: placement.activePlantName ?? '',
              isLocked: isCatalogLocked(state),
              onCancel: placement.cancelPalettePlant
            }
          : null
      }
    />
  );
}
