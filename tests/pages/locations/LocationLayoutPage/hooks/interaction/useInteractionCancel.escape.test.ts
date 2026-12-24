import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import '../../../../../../src/i18n/messages/beds';
import { ITEM_KINDS } from '../../../../../../src/components/beds/layout/utils/layoutTypes';
import { POINTER_KINDS } from '../../../../../../src/components/beds/layout/utils/pointerThreshold';
import { ITEM_GESTURES } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/gestureTypes';
import {
  chosenPlantOf,
  isGestureInProgress,
  itemGestureOf,
  selectedCropIdsOf,
  sowingGestureOf
} from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/interactionView';
import {
  INTERACTION_EVENTS,
  type LayoutInteractionState
} from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/layoutInteractionTypes';
import { useInteractionEscape } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/useInteractionCancel';
import { useLayoutInteraction } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/useLayoutInteraction';
import { useLayoutBrushPlacement } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/useLayoutBrushPlacement';
import { useLayoutEditor } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/useLayoutEditor';
import { TRANSPLANT_PHASES } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/transplantSession';
import { useLayoutSingleCropDrag } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/useLayoutSingleCropDrag';
import {
  getLocationLayout,
  updateLocationLayout
} from '../../../../../../src/services/locations.service';
import { ApiError } from '../../../../../../src/shared/errors/ApiError';
import {
  buildBrushState,
  buildPlaceOneState,
  buildPositionState,
  buildStrokeState,
  buildTransplantState
} from '../../../../../fixtures/layoutInteractionFixtures';
import { buildPlantListItem } from '../../../../../fixtures/plants/buildPlantListItem';
import {
  buildTransplantSession,
  TRANSPLANT_STAGES
} from '../../../../../fixtures/transplantStageFixtures';
import { buildGreenhouseSummary } from '../../../../../fixtures/locations/buildGreenhouse';
import {
  buildLocationLayout,
  buildPlacedBed
} from '../../../../../fixtures/locations/buildLocationLayout';
import { createTestQueryClient } from '../../../../../test-utils/createTestQueryClient';
import { createProvidersWrapper } from '../../../../../test-utils/providersWrapper';

vi.mock('../../../../../../src/services/locations.service', () => ({
  getLocationLayout: vi.fn(),
  updateLocationLayout: vi.fn()
}));

const BED_ID = 'bed-1';
const GREENHOUSE_ID = 'house-1';
const LONG_PRESS_MS = 300;

const layout = buildLocationLayout({
  placedBeds: [
    buildPlacedBed({ id: BED_ID, position: { x: 100, y: 100 }, rotation: 0 })
  ],
  unplacedBeds: [],
  greenhouses: [buildGreenhouseSummary({ id: GREENHOUSE_ID, height: 400 })]
});

const plant = buildPlantListItem();
const actions = {
  escapeTransplant: vi.fn(),
  endPlacement: vi.fn()
};

function setUp(initialState: LayoutInteractionState = buildPositionState()) {
  const { result } = renderHook(
    () => {
      const interaction = useLayoutInteraction(initialState);
      const editor = useLayoutEditor('loc-1', '"1"', layout, interaction);
      const [selected] = editor.placedBeds;
      const brush = useLayoutBrushPlacement({
        isEnabled: true,
        beds: editor.placedBeds,
        cropsByBed: new Map(),
        activePlant: chosenPlantOf(interaction.state),
        activeBedId: null,
        onAnnounceSuccess: vi.fn(),
        onAnnounceWarning: vi.fn(),
        onAnnounceError: vi.fn(),
        addCrops: vi.fn(),
        interaction
      });
      const cropDrag = useLayoutSingleCropDrag({
        bedsById: new Map([[selected.id, selected]]),
        cropsByBed: new Map(),
        evaluateStored: vi.fn(),
        moveCrop: vi.fn(),
        setPreview: vi.fn(),
        onSelectSingleCrop: (cropId) =>
          interaction.dispatch({
            type: INTERACTION_EVENTS.cropsSelected,
            ids: new Set([cropId])
          }),
        onAnnounceError: vi.fn(),
        interaction
      });
      const escape = useInteractionEscape({
        interaction,
        isSaving: false,
        cancelPendingPresses: () => {
          editor.cancelBedPress();
          cropDrag.resetCropDrag();
        },
        placeMany: editor.placeMany,
        deselectItem: editor.deselectBed,
        ...actions
      });
      return { interaction, editor, brush, cropDrag, escape };
    },
    { wrapper: createProvidersWrapper(createTestQueryClient()) }
  );
  return {
    result,
    escape: () => act(() => result.current.escape()),
    state: () => result.current.interaction.state,
    bed: () => result.current.editor.placedBeds[0],
    greenhouse: () => result.current.editor.placedGreenhouses[0]
  };
}

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('Escape during an item gesture', () => {
  it('returns a dragged bed to its position without a history step', () => {
    const { result, escape, bed, state } = setUp();
    act(() => result.current.editor.beginBedDrag(BED_ID));
    act(() => result.current.editor.moveBedDrag(200, 0));
    expect(bed().position).not.toEqual({ x: 100, y: 100 });

    escape();

    expect(bed().position).toEqual({ x: 100, y: 100 });
    expect(itemGestureOf(state())).toBeNull();
    expect(state().item).toEqual({ kind: ITEM_KINDS.bed, id: BED_ID });
    expect(result.current.editor.canUndo).toBe(false);
    expect(result.current.editor.dirty).toBe(false);
  });

  it('returns a bed to the unsaved position it had before the drag', () => {
    const { result, escape, bed } = setUp();
    act(() => result.current.editor.beginBedDrag(BED_ID));
    act(() => result.current.editor.moveBedDrag(200, 0));
    act(() => result.current.editor.endBedDrag());
    const unsaved = bed().position;
    act(() => result.current.editor.beginBedDrag(BED_ID));
    act(() => result.current.editor.moveBedDrag(0, 300));

    escape();

    expect(bed().position).toEqual(unsaved);
    expect(result.current.editor.dirty).toBe(true);
    act(() => result.current.editor.undo());
    expect(bed().position).toEqual({ x: 100, y: 100 });
    expect(result.current.editor.canUndo).toBe(false);
  });

  it('returns the beds of a dragged greenhouse', () => {
    const { result, escape, bed, greenhouse } = setUp();
    const before = [bed().position, greenhouse().position];
    act(() => result.current.editor.greenhouse.startDrag(GREENHOUSE_ID));
    act(() => result.current.editor.greenhouse.dragTo(500, 0));
    expect(bed().position).not.toEqual(before[0]);
    expect(greenhouse().position).not.toEqual(before[1]);

    escape();

    expect([bed().position, greenhouse().position]).toEqual(before);
    expect(result.current.editor.canUndo).toBe(false);
    expect(result.current.editor.dirty).toBe(false);
  });

  it('returns a rotated bed to its rotation', () => {
    const { result, escape, bed, state } = setUp();
    act(() => result.current.editor.selectBed(BED_ID));
    act(() =>
      result.current.interaction.dispatch({
        type: INTERACTION_EVENTS.itemGestureStarted,
        item: { kind: ITEM_KINDS.bed, id: BED_ID },
        gesture: {
          kind: ITEM_GESTURES.bedRotation,
          from: {
            id: BED_ID,
            placement: { position: bed().position, rotation: bed().rotation }
          }
        }
      })
    );
    act(() => result.current.editor.setSelectedRotation(45));
    expect(bed().rotation).toBe(45);

    escape();

    expect(bed().rotation).toBe(0);
    expect(itemGestureOf(state())).toBeNull();
    expect(result.current.editor.dirty).toBe(false);
  });

  it('moves the bed from its restored position afterwards', () => {
    const { result, escape, bed } = setUp();
    act(() => result.current.editor.toggleGridSnap());
    act(() => result.current.editor.beginBedDrag(BED_ID));
    act(() => result.current.editor.moveBedDrag(200, 0));
    escape();
    expect(bed().position).toEqual({ x: 100, y: 100 });

    act(() => result.current.editor.moveBed(BED_ID, 0, 10));

    expect(bed().position).toEqual({ x: 100, y: 110 });
  });

  it('moves the bed from its position after undoing and redoing', () => {
    const { result, bed } = setUp();
    act(() => result.current.editor.toggleGridSnap());
    act(() => result.current.editor.beginBedDrag(BED_ID));
    act(() => result.current.editor.moveBedDrag(200, 0));
    act(() => result.current.editor.endBedDrag());

    act(() => result.current.editor.undo());
    act(() => result.current.editor.moveBed(BED_ID, 0, 10));
    expect(bed().position).toEqual({ x: 100, y: 110 });

    act(() => result.current.editor.redo());
    act(() => result.current.editor.moveBed(BED_ID, 0, 10));
    expect(bed().position).toEqual({ x: 300, y: 110 });
  });

  it('moves the bed from where its greenhouse left it', () => {
    const { result, bed } = setUp();
    act(() => result.current.editor.toggleGridSnap());
    act(() => result.current.editor.moveBed(BED_ID, 0, -10));
    act(() => result.current.editor.greenhouse.startDrag(GREENHOUSE_ID));
    act(() => result.current.editor.greenhouse.dragTo(500, 0));
    act(() => result.current.editor.greenhouse.endDrag());
    expect(bed().position).toEqual({ x: 600, y: 90 });

    act(() => result.current.editor.moveBed(BED_ID, 0, -10));

    expect(bed().position).toEqual({ x: 600, y: 80 });
  });

  it('moves the bed from its saved position after someone else saved', async () => {
    vi.mocked(updateLocationLayout).mockRejectedValue(
      new ApiError('Precondition Failed', 412)
    );
    vi.mocked(getLocationLayout).mockResolvedValue({ layout, etag: '"2"' });
    const { result, bed } = setUp();
    act(() => result.current.editor.toggleGridSnap());
    act(() => result.current.editor.moveBed(BED_ID, 200, 0));
    act(() => result.current.editor.save());
    await waitFor(() => expect(bed().position).toEqual({ x: 100, y: 100 }));

    act(() => result.current.editor.moveBed(BED_ID, 0, 10));

    expect(bed().position).toEqual({ x: 100, y: 110 });
  });

  it('ignores the moves and the release that arrive later', () => {
    const { result, escape, bed, greenhouse } = setUp();
    act(() => result.current.editor.beginBedDrag(BED_ID));
    act(() => result.current.editor.moveBedDrag(200, 0));
    escape();
    act(() => result.current.editor.moveBedDrag(200, 0));
    act(() => result.current.editor.endBedDrag());
    act(() => result.current.editor.greenhouse.startDrag(GREENHOUSE_ID));
    act(() => result.current.editor.greenhouse.dragTo(500, 0));
    escape();
    act(() => result.current.editor.greenhouse.dragTo(500, 0));
    act(() => result.current.editor.greenhouse.endDrag());

    expect(bed().position).toEqual({ x: 100, y: 100 });
    expect(greenhouse().position).toEqual({ x: 0, y: 0 });
    expect(result.current.editor.canUndo).toBe(false);
  });

  it('drops a pending long press', () => {
    vi.useFakeTimers();
    const { result, escape, state } = setUp();
    act(() => result.current.editor.beginBedDrag(BED_ID, POINTER_KINDS.touch));

    escape();
    act(() => vi.advanceTimersByTime(LONG_PRESS_MS));

    expect(itemGestureOf(state())).toBeNull();
  });
});

describe('Escape while sowing', () => {
  it('restores the selection from before a crop drag', () => {
    const previous = new Set(['crop-9']);
    const { result, escape, state } = setUp(
      buildBrushState({ plant, selectedCropIds: previous })
    );
    act(() => result.current.cropDrag.beginCropDrag('crop-1', BED_ID));
    expect(selectedCropIdsOf(state())).toEqual(new Set(['crop-1']));

    escape();

    expect(sowingGestureOf(state())).toBeNull();
    expect(selectedCropIdsOf(state())).toEqual(previous);
    expect(chosenPlantOf(state())).toBe(plant);
  });

  it('cancels the stroke', () => {
    const { result, escape } = setUp(buildBrushState({ plant }));
    act(() => result.current.brush.handlePointerDown({ x: 110, y: 110 }));
    act(() => result.current.brush.handlePointerMove({ x: 150, y: 110 }));
    expect(result.current.brush.isDrawing).toBe(true);

    escape();

    expect(result.current.brush.isDrawing).toBe(false);
  });

  it('cancels the stroke, then the plant and then the selection', () => {
    const selectedCropIds = new Set(['crop-1']);
    const { escape, state } = setUp(
      buildStrokeState({ plant, selectedCropIds })
    );

    escape();
    expect(isGestureInProgress(state())).toBe(false);
    expect(chosenPlantOf(state())).toBe(plant);

    escape();
    expect(chosenPlantOf(state())).toBeNull();
    expect(selectedCropIdsOf(state())).toEqual(selectedCropIds);

    escape();
    expect(selectedCropIdsOf(state()).size).toBe(0);
  });

  it('leaves the tasks to their owners', () => {
    setUp(buildPlaceOneState()).escape();
    expect(actions.endPlacement).toHaveBeenCalledOnce();

    setUp(
      buildTransplantState({ stage: TRANSPLANT_STAGES.placing() })
    ).escape();
    expect(actions.escapeTransplant).toHaveBeenCalledOnce();
  });

  it('leaves the gesture of a transplant to its owner', () => {
    const { escape, state } = setUp(
      buildTransplantState({
        stage: {
          phase: TRANSPLANT_PHASES.placing,
          session: buildTransplantSession(),
          track: { from: { x: 0, y: 0 }, to: { x: 10, y: 0 }, cropId: null }
        }
      })
    );
    const before = state();

    escape();

    expect(actions.escapeTransplant).toHaveBeenCalledOnce();
    expect(state()).toBe(before);
  });
});
