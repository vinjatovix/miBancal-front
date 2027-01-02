import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ITEM_KINDS } from '../../../../../src/components/beds/layout/utils/layoutTypes';
import { INTERACTION_EVENTS } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/layoutInteractionTypes';
import { useInteractionCancel } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/useInteractionCancel';
import { useLayoutInteraction } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/useLayoutInteraction';
import { useLayoutEditor } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useLayoutEditor';
import {
  getLocationLayout,
  updateLocationLayout
} from '../../../../../src/services/locations.service';
import { buildCircleShape } from '../../../../fixtures/beds/buildBedShape';
import {
  buildLocationLayout,
  buildPlacedBed
} from '../../../../fixtures/locations/buildLocationLayout';
import { ITEM_GESTURES } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/gestureTypes';
import { buildPositionState } from '../../../../fixtures/layoutInteractionFixtures';
import { createTestQueryClient } from '../../../../test-utils/createTestQueryClient';
import { createProvidersWrapper } from '../../../../test-utils/providersWrapper';

vi.mock('../../../../../src/services/locations.service', () => ({
  updateLocationLayout: vi.fn(),
  getLocationLayout: vi.fn()
}));

const BED_ID = '22222222-2222-4222-8222-222222222221';
const OTHER_BED_ID = '22222222-2222-4222-8222-222222222222';
const ROUND_BED_ID = '22222222-2222-4222-8222-222222222223';
const START = { x: 100, y: 100 };

const layout = buildLocationLayout({
  placedBeds: [
    buildPlacedBed({ id: BED_ID, position: START, rotation: 0 }),
    buildPlacedBed({
      id: OTHER_BED_ID,
      position: { x: 2000, y: 2000 },
      rotation: 0
    }),
    buildPlacedBed({
      id: ROUND_BED_ID,
      position: { x: 4000, y: 4000 },
      rotation: 0,
      shape: buildCircleShape()
    })
  ]
});

function setUp() {
  const { result } = renderHook(
    () => {
      const interaction = useLayoutInteraction(buildPositionState());
      const editor = useLayoutEditor('loc-1', '"1"', layout, interaction);
      const cancelGesture = useInteractionCancel({
        interaction,
        endBedTurn: editor.endBedTurn
      });
      return { interaction, editor, cancelGesture };
    },
    { wrapper: createProvidersWrapper(createTestQueryClient()) }
  );
  const run = (operate: (editor: typeof result.current.editor) => void) =>
    act(() => operate(result.current.editor));
  const placementOf = (id = BED_ID) => {
    const bed = result.current.editor.placedBeds.find((item) => item.id === id);
    return { ...bed?.position, rotation: bed?.rotation };
  };
  run((editor) => editor.toggleGridSnap());
  run((editor) => editor.toggleNeighborSnap());
  return {
    result,
    run,
    placementOf,
    moveRight: (id = BED_ID) => run((editor) => editor.moveBed(id, 10, 0)),
    undo: () => run((editor) => editor.undo()),
    redo: () => run((editor) => editor.redo()),
    startDial: () => {
      run((editor) => editor.selectBed(BED_ID));
      act(() =>
        result.current.interaction.dispatch({
          type: INTERACTION_EVENTS.itemGestureStarted,
          item: { kind: ITEM_KINDS.bed, id: BED_ID },
          gesture: {
            kind: ITEM_GESTURES.bedRotation,
            from: { id: BED_ID, placement: { position: START, rotation: 0 } }
          }
        })
      );
    },
    turnTo: (rotation: number) =>
      run((editor) => editor.setSelectedRotation(rotation))
  };
}

const UNMOVED = { ...START, rotation: 0 };

describe('useLayoutEditor - undoing turns and arrow moves of a bed', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getLocationLayout).mockResolvedValue({ layout, etag: '"2"' });
    vi.mocked(updateLocationLayout).mockResolvedValue({
      layout,
      etag: '"2"'
    });
  });

  it('undoes and redoes the turn of a bed', () => {
    const { result, run, placementOf, undo, redo } = setUp();

    run((editor) => editor.rotateBedBy(BED_ID, 90));
    expect(placementOf().rotation).toBe(90);

    undo();
    expect(placementOf()).toEqual(UNMOVED);
    expect(result.current.editor.dirty).toBe(false);

    redo();
    expect(placementOf().rotation).toBe(90);
  });

  it('undoes each turn of the button on its own', () => {
    const { run, placementOf, undo } = setUp();
    run((editor) => editor.rotateBedBy(BED_ID, 90));
    run((editor) => editor.rotateBedBy(BED_ID, 90));

    undo();

    expect(placementOf().rotation).toBe(90);
  });

  it('records no step when a round bed does not turn', () => {
    const { result, run } = setUp();

    run((editor) => editor.rotateBedBy(ROUND_BED_ID, 90));

    expect(result.current.editor.canUndo).toBe(false);
  });

  it('undoes and redoes several arrows in a row as one step', () => {
    const { result, placementOf, moveRight, undo, redo } = setUp();
    moveRight();
    moveRight();
    moveRight();
    expect(placementOf().x).toBe(130);

    undo();
    expect(placementOf()).toEqual(UNMOVED);
    expect(result.current.editor.canUndo).toBe(false);

    redo();
    expect(placementOf().x).toBe(130);
  });

  it('keeps apart the arrows of two beds', () => {
    const { placementOf, moveRight, undo } = setUp();
    moveRight();
    moveRight(OTHER_BED_ID);

    undo();

    expect(placementOf(OTHER_BED_ID).x).toBe(2000);
    expect(placementOf().x).toBe(110);
  });

  it('keeps apart the arrows before and after a turn', () => {
    const { run, placementOf, moveRight, undo } = setUp();
    moveRight();
    run((editor) => editor.rotateBedBy(BED_ID, 90));
    moveRight();

    undo();

    expect(placementOf()).toEqual({ x: 110, y: 100, rotation: 90 });
  });

  it('starts a new step with the first arrow after undoing', () => {
    const { run, placementOf, moveRight, undo } = setUp();
    moveRight();
    run((editor) => editor.rotateBedBy(BED_ID, 90));
    undo();
    moveRight();
    expect(placementOf().x).toBe(120);

    undo();

    expect(placementOf().x).toBe(110);
  });

  it('can undo the arrows that follow a save', async () => {
    const { result, run, moveRight } = setUp();
    moveRight();
    run((editor) => editor.save());
    await waitFor(() => expect(result.current.editor.canUndo).toBe(false));
    await waitFor(() => expect(updateLocationLayout).toHaveBeenCalled());

    moveRight();

    expect(result.current.editor.canUndo).toBe(true);
  });

  it('undoes a whole turn of the dial as one step', () => {
    const { result, run, placementOf, startDial, turnTo, undo } = setUp();
    startDial();
    turnTo(10);
    turnTo(25);
    expect(result.current.editor.canUndo).toBe(false);
    run((editor) => editor.endBedTurn());

    expect(placementOf().rotation).toBe(25);
    undo();
    expect(placementOf()).toEqual(UNMOVED);
    expect(result.current.editor.canUndo).toBe(false);
  });

  it('keeps the undo step when the turn of the dial is interrupted', () => {
    const { result, placementOf, startDial, turnTo, undo } = setUp();
    startDial();
    turnTo(25);

    act(() => result.current.cancelGesture());

    expect(placementOf().rotation).toBe(25);
    undo();
    expect(placementOf()).toEqual(UNMOVED);
  });

  it('records no step when the dial is pressed without turning', () => {
    const { result, run, startDial } = setUp();
    startDial();

    run((editor) => editor.endBedTurn());

    expect(result.current.editor.canUndo).toBe(false);
  });

  it('undoes as one step the degrees given to the dial with the keys', () => {
    const { run, placementOf, turnTo, undo } = setUp();
    run((editor) => editor.selectBed(BED_ID));
    turnTo(1);
    turnTo(2);
    turnTo(3);

    undo();

    expect(placementOf()).toEqual(UNMOVED);
  });
});
