import { renderHook } from '@testing-library/react';
import { vi } from 'vitest';

import '../../src/i18n/messages/beds';
import {
  CROP_DETAILS_STATUSES,
  type CropDetailsStatus
} from '../../src/components/beds/layout/CropDetailsCard/cropDetailsTypes';
import type { LayoutShortcutId } from '../../src/components/beds/layout/shortcuts/shortcutVocabulary';
import type { ResolvedBed } from '../../src/components/beds/layout/utils/layoutTypes';
import { selectedCropIdsOf } from '../../src/pages/locations/LocationLayoutPage/hooks/interaction/interactionView';
import { sowingToolOf } from '../../src/pages/locations/LocationLayoutPage/hooks/interaction/layoutInteractionReducer';
import type { LayoutInteractionState } from '../../src/pages/locations/LocationLayoutPage/hooks/interaction/layoutInteractionTypes';
import { INTERACTION_EVENTS } from '../../src/pages/locations/LocationLayoutPage/hooks/interaction/layoutInteractionTypes';
import {
  useSowingTool,
  type ChooseSowingTool
} from '../../src/pages/locations/LocationLayoutPage/hooks/interaction/useSowingTool';
import { SAVE_PHASES } from '../../src/pages/locations/LocationLayoutPage/hooks/interaction/savePhases';
import { useLayoutInteraction } from '../../src/pages/locations/LocationLayoutPage/hooks/interaction/useLayoutInteraction';
import { useTransplantStage } from '../../src/pages/locations/LocationLayoutPage/hooks/interaction/useTransplantStage';
import {
  TRANSPLANT_PHASES,
  withPattern
} from '../../src/pages/locations/LocationLayoutPage/hooks/transplantSession';
import type { BrushPatternType } from '../../src/types/PlantInstance/brushSelectionTypes';
import { TRANSPLANT_BLOCKS } from '../../src/pages/locations/LocationLayoutPage/hooks/transplantPlan';
import {
  useLayoutCommands,
  type LayoutCommands,
  type UseLayoutCommandsParams
} from '../../src/pages/locations/LocationLayoutPage/hooks/useLayoutCommands';
import { SEEDBED_TYPE } from '../../src/types/Bed/Bed';
import {
  buildCircleShape,
  buildRectangleShape
} from '../fixtures/beds/buildBedShape';

export const BED: ResolvedBed = {
  id: 'bed-1',
  name: 'Bancal',
  width: 100,
  height: 100,
  shape: buildRectangleShape(),
  position: { x: 0, y: 0 },
  rotation: 0
};
export const ROUND_BED: ResolvedBed = { ...BED, shape: buildCircleShape() };
export const SEEDBED: ResolvedBed = { ...BED, bedType: SEEDBED_TYPE };
export const HOUSE_ID = 'house-1';

export const calls = {
  rotateBed: vi.fn(),
  unplaceBed: vi.fn(),
  editBed: vi.fn(),
  deleteBed: vi.fn(),
  duplicateBed: vi.fn(),
  viewAnomalies: vi.fn(),
  rotateHouse: vi.fn(),
  unplaceHouse: vi.fn(),
  editHouse: vi.fn(),
  deleteHouse: vi.fn(),
  setTool: vi.fn(),
  setPattern: vi.fn(),
  duplicateCrops: vi.fn(),
  deleteCrops: vi.fn(),
  retire: vi.fn(),
  remind: vi.fn(),
  transplant: vi.fn(),
  save: vi.fn(),
  undo: vi.fn(),
  redo: vi.fn(),
  changeMode: vi.fn(),
  fit: vi.fn(),
  zoomIn: vi.fn(),
  zoomOut: vi.fn(),
  openLayers: vi.fn(),
  toggleFullscreen: vi.fn(),
  exportPdf: vi.fn(),
  openAddMenu: vi.fn(),
  toggleGridSnap: vi.fn(),
  toggleNeighborSnap: vi.fn(),
  deselect: vi.fn(),
  placeMany: vi.fn(),
  cancelPresses: vi.fn(),
  escapeTransplant: vi.fn()
};

export interface CommandOptions {
  readonly bed?: ResolvedBed;
  readonly greenhouseId?: string;
  readonly dirty?: boolean;
  readonly saving?: boolean;
  readonly isMobile?: boolean;
  readonly isSavingNorth?: boolean;
  readonly detailsStatus?: CropDetailsStatus;
  readonly canRetire?: boolean;
  readonly reminderBlocked?: boolean;
  readonly transplantBlocked?: boolean;
  readonly bedDuplication?: Partial<UseLayoutCommandsParams['bedDuplication']>;
  readonly workspace?: Partial<UseLayoutCommandsParams['workspaceActions']>;
}

function triggerRefFor(onPress: () => void) {
  const button = document.createElement('button');
  button.addEventListener('click', () => onPress());
  return { current: button };
}

function paramsFor(
  interaction: ReturnType<typeof useLayoutInteraction>,
  chooseTool: ChooseSowingTool,
  stage: ReturnType<typeof useTransplantStage>,
  options: CommandOptions
): UseLayoutCommandsParams {
  const { state } = interaction;
  const { bed, dirty = false } = options;
  const { session } = stage;
  return {
    interaction,
    editor: {
      mode: state.activity.mode,
      placedBeds: bed ? [bed] : [],
      selectedGreenhouseId: options.greenhouseId ?? null,
      greenhouse: { rotate: calls.rotateHouse, unplace: calls.unplaceHouse },
      dirty,
      rotateBedBy: calls.rotateBed,
      unplaceSelected: calls.unplaceBed,
      deselectBed: calls.deselect,
      placeMany: calls.placeMany,
      toggleGridSnap: calls.toggleGridSnap,
      toggleNeighborSnap: calls.toggleNeighborSnap
    } as never,
    placement: {
      interaction,
      toolMode: sowingToolOf(state),
      activePlant: null,
      holeSelection: null,
      selectedCrops: [],
      selectedCropCount: selectedCropIdsOf(state).size,
      cropDetails: {
        status: options.detailsStatus ?? CROP_DETAILS_STATUSES.ready
      },
      retirement: { open: calls.retire, canRetire: options.canRetire ?? true },
      setToolMode: (...choice: Parameters<typeof chooseTool>) => {
        calls.setTool(...choice);
        chooseTool(...choice);
      },
      clearSelection: () =>
        interaction.dispatch({
          type: INTERACTION_EVENTS.cropsSelected,
          ids: new Set()
        }),
      setBrushPattern: calls.setPattern,
      duplicateSelectedCrops: calls.duplicateCrops,
      deleteSelectedCrops: calls.deleteCrops
    } as never,
    selectedBed: bed,
    bedActions: {
      setIsEditOpen: calls.editBed,
      setIsDeleteOpen: calls.deleteBed
    },
    bedDuplication: {
      onDuplicate: calls.duplicateBed,
      blockedReason: undefined,
      isRunning: false,
      ...options.bedDuplication
    },
    greenhouseDialogs: {
      openEdit: calls.editHouse,
      openDelete: calls.deleteHouse
    },
    selectionReminder: {
      plan: { ok: !options.reminderBlocked },
      open: calls.remind
    } as never,
    viewSurfaces: {
      transplant: {
        open: calls.transplant,
        block: options.transplantBlocked ? TRANSPLANT_BLOCKS.unsaved : null,
        escape: calls.escapeTransplant,
        isPlacing: stage.phase === TRANSPLANT_PHASES.placing,
        draft: session,
        setPattern: (pattern: BrushPatternType) =>
          stage.updateSession((current) => withPattern(current, pattern))
      }
    } as never,
    workspaceActions: {
      dirty: true,
      saving: false,
      isSaveBlocked: false,
      onSave: calls.save,
      onDiscard: vi.fn(),
      canUndo: true,
      onUndo: calls.undo,
      canRedo: true,
      onRedo: calls.redo,
      ...options.workspace
    },
    isMobile: options.isMobile ?? false,
    isSavingNorth: options.isSavingNorth ?? false,
    onViewAnomalies: calls.viewAnomalies,
    onModeChange: calls.changeMode,
    onFitToView: calls.fit,
    viewport: { zoomIn: calls.zoomIn, zoomOut: calls.zoomOut },
    onToggleFullscreen: calls.toggleFullscreen,
    onExportPdf: calls.exportPdf,
    layersTriggerRef: triggerRefFor(calls.openLayers),
    addTriggerRef: triggerRefFor(calls.openAddMenu),
    cancelPendingPresses: calls.cancelPresses
  };
}

export function commandsFor(
  state: LayoutInteractionState,
  options: CommandOptions = {}
) {
  const { result } = renderHook(() => {
    const interaction = useLayoutInteraction(
      options.saving ? { ...state, saving: SAVE_PHASES.saving } : state
    );
    const { setToolMode } = useSowingTool(interaction);
    const stage = useTransplantStage(interaction);
    return {
      interaction,
      commands: useLayoutCommands(
        paramsFor(interaction, setToolMode, stage, options)
      )
    };
  });
  return result;
}

export type CommandId = keyof LayoutCommands & LayoutShortcutId;

export function blockedAmong(
  ids: readonly CommandId[],
  state: LayoutInteractionState,
  options: CommandOptions = {}
): readonly CommandId[] {
  const { commands } = commandsFor(state, options).current;
  return ids.filter((id) => commands[id].isBlocked);
}
