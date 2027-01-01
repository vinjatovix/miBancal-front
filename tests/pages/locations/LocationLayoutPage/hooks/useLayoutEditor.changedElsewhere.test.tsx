import { QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { DraftPlacement } from '../../../../../src/components/beds/layout/utils/layoutTypes';
import { SAVE_PHASES } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/savePhases';
import { useLayoutInteraction } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/useLayoutInteraction';
import { INTERACTION_EVENTS } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/layoutInteractionTypes';
import { useLayoutEditor } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useLayoutEditor';
import { updateLocationLayout } from '../../../../../src/services/locations.service';
import { AuthProvider } from '../../../../../src/shared/auth/AuthContext';
import type { LocationLayoutResponse } from '../../../../../src/types/Location/LocationLayout';
import { buildPositionState } from '../../../../fixtures/layoutInteractionFixtures';
import { buildGreenhouseSummary } from '../../../../fixtures/locations/buildGreenhouse';
import {
  buildLocationLayout,
  buildPlacedBed
} from '../../../../fixtures/locations/buildLocationLayout';
import { createTestQueryClient } from '../../../../test-utils/createTestQueryClient';

vi.mock('../../../../../src/services/locations.service', () => ({
  updateLocationLayout: vi.fn(),
  getLocationLayout: vi.fn()
}));

const BED = '22222222-2222-4222-8222-222222222221';
const GREENHOUSE = '66666666-6666-4666-8666-666666666661';
const NORTH = { x: 90, y: 90 };
const WELL = { x: 90, y: 1290 };
const CENTRE = { x: 690, y: 90 };
const SOUTH = { x: 690, y: 690 };

function planWithBed(position = NORTH, rotation = 0): LocationLayoutResponse {
  return buildLocationLayout({
    placedBeds: [buildPlacedBed({ id: BED, position, rotation })],
    unplacedBeds: []
  });
}

function renderEditor(initial: LocationLayoutResponse = planWithBed()) {
  const queryClient = createTestQueryClient();
  const view = renderHook(
    ({ layout }) => {
      const interaction = useLayoutInteraction(buildPositionState());
      const editor = useLayoutEditor('loc-1', '"1"', layout, interaction);
      return { interaction, editor };
    },
    {
      initialProps: { layout: initial },
      wrapper: ({ children }) => (
        <QueryClientProvider client={queryClient}>
          <AuthProvider>{children}</AuthProvider>
        </QueryClientProvider>
      )
    }
  );
  const editor = () => view.result.current.editor;
  return {
    editor,
    dispatch: view.result.current.interaction.dispatch,
    receive: (layout: LocationLayoutResponse) => view.rerender({ layout }),
    placementOf: (id: string): DraftPlacement | undefined => {
      const { placedBeds, placedGreenhouses } = editor();
      const item = [...placedBeds, ...placedGreenhouses].find(
        (candidate) => candidate.id === id
      );
      return item && { position: item.position, rotation: item.rotation };
    },
    undo: () => act(() => editor().undo()),
    redo: () => act(() => editor().redo())
  };
}

type EditorView = ReturnType<typeof renderEditor>;

function startDrag({ editor }: EditorView): void {
  act(() => editor().beginBedDrag(BED));
}

function dragBy({ editor }: EditorView, dx: number, dy: number): void {
  act(() => editor().moveBedDrag(dx, dy));
}

function endDrag({ editor }: EditorView): void {
  act(() => editor().endBedDrag());
}

function dragBed(view: EditorView, dx: number, dy: number): void {
  startDrag(view);
  dragBy(view, dx, dy);
  endDrag(view);
}

function expectFree(
  { placementOf, editor }: EditorView,
  placement: DraftPlacement
): void {
  expect(placementOf(BED)).toEqual(placement);
  expect(editor().dirty).toBe(false);
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(updateLocationLayout).mockReturnValue(new Promise(() => undefined));
});

describe('useLayoutEditor when someone else changes the same bed', () => {
  it('keeps my move and undoes it to the place given by the other person', () => {
    const view = renderEditor();
    dragBed(view, 600, 0);

    view.receive(planWithBed(WELL));
    expect(view.placementOf(BED)?.position).toEqual(CENTRE);

    view.undo();
    expectFree(view, { position: WELL, rotation: 0 });
    expect(view.editor().canUndo).toBe(false);

    view.redo();
    expect(view.placementOf(BED)?.position).toEqual(CENTRE);
    expect(view.editor().dirty).toBe(true);
  });

  it('walks two moves of mine back and forth', () => {
    const view = renderEditor();
    dragBed(view, 600, 0);
    dragBed(view, 0, 600);

    view.receive(planWithBed(WELL));
    expect(view.placementOf(BED)?.position).toEqual(SOUTH);
    view.undo();
    expect(view.placementOf(BED)?.position).toEqual(CENTRE);
    view.undo();
    expectFree(view, { position: WELL, rotation: 0 });
    view.redo();
    expect(view.placementOf(BED)?.position).toEqual(CENTRE);
    view.redo();
    expect(view.placementOf(BED)?.position).toEqual(SOUTH);
  });

  it('redoes after the change a move undone before it', () => {
    const view = renderEditor();
    dragBed(view, 600, 0);
    view.undo();

    view.receive(planWithBed(WELL));
    expectFree(view, { position: WELL, rotation: 0 });
    view.redo();
    expect(view.placementOf(BED)?.position).toEqual(CENTRE);
    view.undo();

    expectFree(view, { position: WELL, rotation: 0 });
  });

  it('redoes my move with the turn given later by the other person', () => {
    const view = renderEditor();
    dragBed(view, 600, 0);
    view.undo();

    view.receive(planWithBed(WELL));
    view.receive(planWithBed(WELL, 90));
    view.redo();

    expect(view.placementOf(BED)).toEqual({ position: CENTRE, rotation: 90 });
  });

  it('keeps my move and the turn of the other person', async () => {
    const view = renderEditor();
    dragBed(view, 600, 0);

    view.receive(planWithBed(NORTH, 90));

    expect(view.placementOf(BED)).toEqual({ position: CENTRE, rotation: 90 });
    act(() => view.editor().save());
    await waitFor(() => expect(updateLocationLayout).toHaveBeenCalledOnce());
    expect(vi.mocked(updateLocationLayout).mock.calls[0]?.[1].beds).toEqual([
      { id: BED, position: CENTRE }
    ]);
  });

  it('keeps my turn and the move of the other person', () => {
    const view = renderEditor();
    act(() => view.editor().rotateBedBy(BED, 90));

    view.receive(planWithBed(WELL));

    expect(view.placementOf(BED)).toEqual({ position: WELL, rotation: 90 });
  });

  it('undoes the turn of a greenhouse without moving back the bed moved by the other person', () => {
    const greenhouse = buildGreenhouseSummary({
      id: GREENHOUSE,
      height: 600,
      position: { x: 0, y: 0 },
      rotation: 0
    });
    const garden = (bedPosition: typeof NORTH) =>
      buildLocationLayout({
        placedBeds: [
          buildPlacedBed({ id: BED, position: bedPosition, rotation: 0 })
        ],
        unplacedBeds: [],
        greenhouses: [greenhouse]
      });
    const view = renderEditor(garden(NORTH));
    act(() => view.editor().selectGreenhouse(GREENHOUSE));
    act(() => view.editor().greenhouse.rotate(90));
    const turned = view.placementOf(BED);
    expect(turned?.rotation).toBe(90);

    view.receive(garden(WELL));
    expect(view.placementOf(BED)).toEqual(turned);
    view.undo();

    expectFree(view, { position: WELL, rotation: 0 });
    expect(view.placementOf(GREENHOUSE)?.rotation).toBe(0);
  });

  it('waits for the end of a drag to take the new plan', () => {
    const view = renderEditor();
    startDrag(view);
    dragBy(view, 300, 0);

    view.receive(planWithBed(WELL));
    dragBy(view, 300, 0);
    endDrag(view);

    expect(view.placementOf(BED)?.position).toEqual(CENTRE);
    view.undo();
    expectFree(view, { position: WELL, rotation: 0 });
  });

  it('moves with the arrows from the new place', () => {
    const view = renderEditor();
    act(() => view.editor().moveBed(BED, 600, 0));
    act(() => view.editor().moveBed(BED, -600, 0));

    view.receive(planWithBed(WELL));
    act(() => view.editor().moveBed(BED, 600, 0));

    expect(view.placementOf(BED)?.position).toEqual({
      x: CENTRE.x,
      y: WELL.y
    });
  });

  it('leaves nothing to undo when the bed no longer exists', () => {
    const view = renderEditor();
    dragBed(view, 600, 0);

    view.receive(buildLocationLayout({ placedBeds: [], unplacedBeds: [] }));

    expect(view.editor().dirty).toBe(false);
    expect(view.editor().canUndo).toBe(false);
  });

  it('waits for the end of the save to take the new plan', () => {
    const view = renderEditor();
    dragBed(view, 600, 0);
    act(() => view.dispatch({ type: INTERACTION_EVENTS.savingStarted }));

    view.receive(planWithBed(CENTRE));
    expect(view.editor().dirty).toBe(true);
    act(() =>
      view.dispatch({
        type: INTERACTION_EVENTS.savePhaseChanged,
        phase: SAVE_PHASES.idle
      })
    );

    expectFree(view, { position: CENTRE, rotation: 0 });
    expect(view.editor().canUndo).toBe(false);
    view.receive(planWithBed(WELL));
    expectFree(view, { position: WELL, rotation: 0 });
  });
});
