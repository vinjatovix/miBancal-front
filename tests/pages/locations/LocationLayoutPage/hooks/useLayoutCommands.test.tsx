import { act } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { CROP_DETAILS_STATUSES } from '../../../../../src/components/beds/layout/CropDetailsCard/cropDetailsTypes';
import { LAYOUT_SHORTCUT_IDS as IDS } from '../../../../../src/components/beds/layout/shortcuts/shortcutVocabulary';
import {
  ITEM_KINDS,
  LAYOUT_MODES
} from '../../../../../src/components/beds/layout/utils/layoutTypes';
import {
  itemGestureOf,
  selectedCropIdsOf,
  transplantStageOf
} from '../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/interactionView';
import { sowingToolOf } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/layoutInteractionReducer';
import type { LayoutInteractionState } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/layoutInteractionTypes';
import { SEEDBED_TYPE } from '../../../../../src/types/Bed/Bed';
import {
  BRUSH_PATTERNS,
  PLANTING_TOOLS
} from '../../../../../src/types/PlantInstance/brushSelectionTypes';
import {
  buildBrushState,
  buildItemDragState,
  buildPositionState,
  buildReadState,
  buildSelectState,
  buildStrokeState,
  buildTransplantState,
  buildUnplacedStrokeState
} from '../../../../fixtures/layoutInteractionFixtures';
import {
  buildTransplantSession,
  TRANSPLANT_STAGES
} from '../../../../fixtures/transplantStageFixtures';
import {
  BED,
  blockedAmong,
  calls,
  commandsFor,
  HOUSE_ID,
  ROUND_BED,
  SEEDBED,
  type CommandId,
  type CommandOptions
} from '../../../../test-utils/layoutCommandsHarness';

const BED_STATE = buildPositionState({
  item: { kind: ITEM_KINDS.bed, id: BED.id }
});
const HOUSE_STATE = buildPositionState({
  item: { kind: ITEM_KINDS.greenhouse, id: HOUSE_ID }
});
const selectedCropIds = new Set(['crop-1']);
const SELECTION = buildSelectState({ selectedCropIds });
const BRUSH_SELECTION = buildBrushState({ selectedCropIds });
const WITH_BED: CommandOptions = { bed: BED };
const WITH_HOUSE: CommandOptions = { greenhouseId: HOUSE_ID };

const BED_IDS = [
  IDS.rotateBed,
  IDS.unplaceBed,
  IDS.editBed,
  IDS.duplicateBed,
  IDS.bedAnomalies,
  IDS.deleteBed
] as const;
const HOUSE_WRITES = [IDS.editGreenhouse, IDS.deleteGreenhouse] as const;
const BAR_IDS = [
  IDS.createReminder,
  IDS.transplantCrops,
  IDS.retireCrops,
  IDS.duplicateCrops
] as const;
const TOOL_IDS = [IDS.selectTool, IDS.brushTool, IDS.individualBrush] as const;
const PATTERN_IDS = [
  IDS.individualPattern,
  IDS.singleRowPattern,
  IDS.doubleRowPattern,
  IDS.staggeredPattern
] as const;

type Row = readonly [
  CommandId,
  LayoutInteractionState,
  CommandOptions,
  keyof typeof calls,
  readonly unknown[]
];

const ROWS: readonly Row[] = [
  [IDS.readMode, BED_STATE, {}, 'changeMode', [LAYOUT_MODES.read]],
  [IDS.positionMode, SELECTION, {}, 'changeMode', [LAYOUT_MODES.position]],
  [IDS.plantsMode, BED_STATE, {}, 'changeMode', [LAYOUT_MODES.plants]],
  [IDS.fitToView, SELECTION, {}, 'fit', []],
  [IDS.zoomIn, SELECTION, {}, 'zoomIn', []],
  [IDS.zoomOut, SELECTION, {}, 'zoomOut', []],
  [IDS.layers, SELECTION, {}, 'openLayers', []],
  [IDS.fullscreen, SELECTION, {}, 'toggleFullscreen', []],
  [IDS.exportPdf, SELECTION, WITH_BED, 'exportPdf', []],
  [IDS.addElement, BED_STATE, {}, 'openAddMenu', []],
  [IDS.gridSnap, BED_STATE, {}, 'toggleGridSnap', []],
  [IDS.neighborSnap, BED_STATE, {}, 'toggleNeighborSnap', []],
  [IDS.save, SELECTION, {}, 'save', []],
  [IDS.undo, SELECTION, {}, 'undo', []],
  [IDS.redo, SELECTION, {}, 'redo', []],
  [IDS.readAnomalies, buildReadState(), WITH_BED, 'viewAnomalies', []],
  [IDS.rotateBed, BED_STATE, WITH_BED, 'rotateBed', [BED.id, 90]],
  [IDS.unplaceBed, BED_STATE, WITH_BED, 'unplaceBed', []],
  [IDS.editBed, BED_STATE, WITH_BED, 'editBed', [true]],
  [IDS.duplicateBed, BED_STATE, WITH_BED, 'duplicateBed', []],
  [IDS.bedAnomalies, BED_STATE, WITH_BED, 'viewAnomalies', []],
  [IDS.deleteBed, BED_STATE, WITH_BED, 'deleteBed', [true]],
  [IDS.editGreenhouse, HOUSE_STATE, WITH_HOUSE, 'editHouse', [HOUSE_ID]],
  [IDS.rotateGreenhouse, HOUSE_STATE, WITH_HOUSE, 'rotateHouse', [90]],
  [IDS.unplaceGreenhouse, HOUSE_STATE, WITH_HOUSE, 'unplaceHouse', []],
  [IDS.deleteGreenhouse, HOUSE_STATE, WITH_HOUSE, 'deleteHouse', [HOUSE_ID]],
  [IDS.createReminder, SELECTION, {}, 'remind', []],
  [IDS.transplantCrops, SELECTION, {}, 'transplant', []],
  [IDS.retireCrops, SELECTION, {}, 'retire', []],
  [IDS.duplicateCrops, SELECTION, {}, 'duplicateCrops', []],
  [IDS.deleteCrops, SELECTION, {}, 'deleteCrops', []],
  [IDS.selectTool, BRUSH_SELECTION, {}, 'setTool', [PLANTING_TOOLS.select]],
  [IDS.brushTool, SELECTION, {}, 'setTool', [PLANTING_TOOLS.brush]],
  [
    IDS.singleRowPattern,
    BRUSH_SELECTION,
    WITH_BED,
    'setPattern',
    [BRUSH_PATTERNS.singleRow]
  ]
];

describe('useLayoutCommands', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it.each(ROWS)('runs %s like its button', (id, state, options, call, args) => {
    const command = commandsFor(state, options).current.commands[id];

    expect(command.isBlocked).toBe(false);
    act(() => command.run());
    expect(calls[call]).toHaveBeenCalledExactlyOnceWith(...args);
  });

  it('blocks the commands whose button is not visible', () => {
    expect(blockedAmong(BED_IDS, BED_STATE)).toEqual(BED_IDS);
    expect(blockedAmong(HOUSE_WRITES, HOUSE_STATE)).toEqual(HOUSE_WRITES);
    expect(blockedAmong(BAR_IDS, BRUSH_SELECTION)).toEqual(BAR_IDS);
    expect(blockedAmong(BAR_IDS, buildSelectState())).toEqual(BAR_IDS);
    expect(
      blockedAmong(PATTERN_IDS, buildBrushState(), { bed: SEEDBED })
    ).toEqual(PATTERN_IDS);
  });

  it('blocks only the keys that change the plan while it is being saved', () => {
    const ids = [
      IDS.zoomIn,
      IDS.zoomOut,
      IDS.layers,
      IDS.fullscreen,
      IDS.exportPdf,
      IDS.addElement,
      IDS.gridSnap,
      IDS.neighborSnap
    ] as const;

    expect(blockedAmong(ids, BED_STATE, { ...WITH_BED, saving: true })).toEqual(
      [IDS.addElement, IDS.gridSnap, IDS.neighborSnap]
    );
  });

  it('blocks the PDF without placed beds', () => {
    expect(blockedAmong([IDS.exportPdf], BED_STATE)).toEqual([IDS.exportPdf]);
  });

  it('blocks the rotation of a round bed', () => {
    expect(blockedAmong(BED_IDS, BED_STATE, { bed: ROUND_BED })).toEqual([
      IDS.rotateBed
    ]);
  });

  it('blocks each selection command with the reason of its button', () => {
    const blocked = (options: CommandOptions) =>
      blockedAmong(BAR_IDS, SELECTION, options);

    expect(blocked({ canRetire: false })).toEqual([IDS.retireCrops]);
    expect(blocked({ reminderBlocked: true })).toEqual([IDS.createReminder]);
    expect(blocked({ transplantBlocked: true })).toEqual([IDS.transplantCrops]);
    expect(blocked({ detailsStatus: CROP_DETAILS_STATUSES.loading })).toEqual([
      IDS.duplicateCrops
    ]);
    expect(blocked({ detailsStatus: CROP_DETAILS_STATUSES.error })).toEqual([]);
  });

  it('blocks editing and deleting a greenhouse with unsaved changes', () => {
    expect(
      blockedAmong(
        [...HOUSE_WRITES, IDS.rotateGreenhouse, IDS.unplaceGreenhouse],
        HOUSE_STATE,
        { ...WITH_HOUSE, dirty: true }
      )
    ).toEqual(HOUSE_WRITES);
  });

  it('blocks a bed like the visible surface', () => {
    const saving = { ...WITH_BED, saving: true };
    const isRunning = { ...WITH_BED, bedDuplication: { isRunning: true } };

    expect(blockedAmong(BED_IDS, BED_STATE, saving)).toEqual([]);
    expect(
      blockedAmong(BED_IDS, BED_STATE, { ...saving, isMobile: true })
    ).toEqual(BED_IDS);
    expect(blockedAmong(BED_IDS, BED_STATE, isRunning)).toEqual(BED_IDS);
    expect(
      blockedAmong(BED_IDS, BED_STATE, {
        ...WITH_BED,
        bedDuplication: { blockedReason: 'Guarda antes' }
      })
    ).toEqual([IDS.duplicateBed]);
  });

  it('blocks the sowing commands while the planting is being saved', () => {
    const saving = { ...WITH_BED, saving: true };
    const selection = [...BAR_IDS, IDS.deleteCrops, ...TOOL_IDS];

    expect(blockedAmong(selection, SELECTION, saving)).toEqual(selection);
    expect(blockedAmong(PATTERN_IDS, BRUSH_SELECTION, saving)).toEqual(
      PATTERN_IDS
    );
  });

  it('blocks every action on the selected crops with the brush', () => {
    const actions = [...BAR_IDS, IDS.deleteCrops];

    expect(blockedAmong(actions, SELECTION)).toEqual([]);
    expect(blockedAmong(actions, BRUSH_SELECTION)).toEqual(actions);
  });

  it('blocks only the patterns while marked crops are being placed', () => {
    expect(
      blockedAmong([...TOOL_IDS, ...PATTERN_IDS], buildUnplacedStrokeState())
    ).toEqual(PATTERN_IDS);
  });

  it.each([
    [IDS.individualPattern, BRUSH_PATTERNS.individual],
    [IDS.singleRowPattern, BRUSH_PATTERNS.singleRow],
    [IDS.doubleRowPattern, BRUSH_PATTERNS.doubleRow],
    [IDS.staggeredPattern, BRUSH_PATTERNS.staggeredTriangle]
  ])(
    'changes with %s the pattern of the transplant and not the one of the brush',
    (id, pattern) => {
      const result = commandsFor(
        buildTransplantState({ stage: TRANSPLANT_STAGES.placing() }),
        WITH_BED
      );
      const before = result.current.interaction.state.brushPattern;
      expect(result.current.commands[id].isBlocked).toBe(false);

      act(() => result.current.commands[id].run());

      const { state } = result.current.interaction;
      const stage = transplantStageOf(state);
      expect(stage && 'session' in stage && stage.session.pattern).toBe(
        pattern
      );
      expect(state.brushPattern).toBe(before);
      expect(calls.setPattern).not.toHaveBeenCalled();
    }
  );

  it.each([
    [
      'in a seedbed',
      TRANSPLANT_STAGES.placing(buildTransplantSession('bed-2', SEEDBED_TYPE))
    ],
    ['during a stroke', TRANSPLANT_STAGES.drawing()],
    ['while submitting', TRANSPLANT_STAGES.submitting()]
  ])('blocks the patterns of a transplant %s', (_when, stage) => {
    expect(
      blockedAmong(PATTERN_IDS, buildTransplantState({ stage }), WITH_BED)
    ).toEqual(PATTERN_IDS);
  });

  it.each([
    ['without changes', SELECTION, { dirty: false }],
    ['while saving', SELECTION, { saving: true }],
    ['during a stroke', buildStrokeState(), {}],
    ['during a bed drag', buildItemDragState(), {}]
  ])('blocks saving %s', (_when, state, workspace) => {
    expect(blockedAmong([IDS.save], state, { workspace })).toEqual([IDS.save]);
  });

  it.each([
    ['the plan is being saved', { saving: true }],
    ['the north is being saved', { isSavingNorth: true }]
  ])('blocks saving while %s', (_when, options) => {
    expect(blockedAmong([IDS.save], SELECTION, options)).toEqual([IDS.save]);
  });

  it('blocks undoing and redoing without history', () => {
    const history = [IDS.undo, IDS.redo] as const;

    expect(
      blockedAmong(history, SELECTION, {
        workspace: { canUndo: false, canRedo: false }
      })
    ).toEqual(history);
  });

  it.each([
    ['a bed', BED, BRUSH_PATTERNS.individual],
    ['a seedbed', SEEDBED, BRUSH_PATTERNS.doubleRow]
  ])('chooses the individual brush on %s', (_bed, bed, brushPattern) => {
    const result = commandsFor(
      buildSelectState({ brushPattern: BRUSH_PATTERNS.doubleRow }),
      { bed }
    );

    act(() => result.current.commands[IDS.individualBrush].run());

    const { state } = result.current.interaction;
    expect(sowingToolOf(state)).toBe(PLANTING_TOOLS.brush);
    expect(state.brushPattern).toBe(brushPattern);
  });

  it('drops the pending long presses when it chooses the individual brush', () => {
    const result = commandsFor(SELECTION);

    act(() => result.current.commands[IDS.individualBrush].run());

    expect(calls.cancelPresses).toHaveBeenCalledOnce();
  });

  it('takes the Escape step of the current state', () => {
    const dragging = commandsFor(buildItemDragState());
    act(() => dragging.current.commands[IDS.escape].run());
    expect(itemGestureOf(dragging.current.interaction.state)).toBeNull();
    expect(calls.placeMany).toHaveBeenCalledOnce();

    const saving = commandsFor(SELECTION, { saving: true });
    act(() => saving.current.commands[IDS.escape].run());
    expect(selectedCropIdsOf(saving.current.interaction.state)).toEqual(
      selectedCropIds
    );
  });
});
