import { QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  INTERACTION_EVENTS,
  type LayoutInteractionEvent
} from '../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/layoutInteractionTypes';
import { SAVE_PHASES } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/savePhases';
import { useLayoutInteraction } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/useLayoutInteraction';
import {
  useLayoutEditor,
  type LayoutEditor
} from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useLayoutEditor';
import {
  getLocationLayout,
  updateLocationLayout
} from '../../../../../src/services/locations.service';
import { ApiError } from '../../../../../src/shared/errors/ApiError';
import { AuthProvider } from '../../../../../src/shared/auth/AuthContext';
import { ToastProvider } from '../../../../../src/shared/toast/ToastContext';
import { toastStore } from '../../../../../src/shared/toast/toastStore';
import {
  buildLocationLayout,
  buildPlacedBed,
  buildUnplacedBed
} from '../../../../fixtures/locations/buildLocationLayout';
import { buildGreenhouseSummary } from '../../../../fixtures/locations/buildGreenhouse';
import { buildCircleShape } from '../../../../fixtures/beds/buildBedShape';
import { buildPositionState } from '../../../../fixtures/layoutInteractionFixtures';
import { createTestQueryClient } from '../../../../test-utils/createTestQueryClient';

vi.mock('../../../../../src/services/locations.service', () => ({
  updateLocationLayout: vi.fn(),
  getLocationLayout: vi.fn()
}));

const mockedUpdateLocationLayout = vi.mocked(updateLocationLayout);
const mockedGetLocationLayout = vi.mocked(getLocationLayout);

const PLACED_ID = '22222222-2222-4222-8222-222222222221';
const UNPLACED_ID = '33333333-3333-4333-8333-333333333331';

const layout = buildLocationLayout({
  placedBeds: [
    buildPlacedBed({ id: PLACED_ID, position: { x: 100, y: 100 }, rotation: 0 })
  ],
  unplacedBeds: [buildUnplacedBed({ id: UNPLACED_ID })]
});

function renderEditor(etag = '"1"', shownLayout = layout) {
  const queryClient = createTestQueryClient();
  return renderHook(() => useLayoutEditor('loc-1', etag, shownLayout), {
    wrapper: ({ children }) => (
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <ToastProvider>{children}</ToastProvider>
        </AuthProvider>
      </QueryClientProvider>
    )
  });
}

describe('useLayoutEditor', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    toastStore.clearToasts();
    mockedGetLocationLayout.mockResolvedValue({ layout, etag: '"2"' });
  });

  it('starts in read mode and resolves placed and unplaced beds', () => {
    const { result } = renderEditor();
    expect(result.current.mode).toBe('read');
    expect(result.current.placedBeds).toHaveLength(1);
    expect(result.current.unplacedBeds).toHaveLength(1);
    expect(result.current.viewBox).toMatch(/\d/);
    expect(result.current.dirty).toBe(false);
  });

  it('toggles between read and position modes', () => {
    const { result } = renderEditor();
    act(() => result.current.toggleMode());
    expect(result.current.mode).toBe('position');
    act(() => result.current.toggleMode());
    expect(result.current.mode).toBe('read');
  });

  it('enters and leaves planting mode', () => {
    const { result } = renderEditor();
    act(() => result.current.startPlanting(PLACED_ID));
    expect(result.current.mode).toBe('plants');
    expect(result.current.selectedId).toBe(PLACED_ID);
    act(() => result.current.stopPlanting());
    expect(result.current.mode).toBe('read');
  });

  it('toggles grid and neighbor snapping', () => {
    const { result } = renderEditor();
    act(() => result.current.toggleGridSnap());
    expect(result.current.gridSnapEnabled).toBe(false);
    act(() => result.current.toggleNeighborSnap());
    expect(result.current.neighborSnapEnabled).toBe(false);
  });

  it('selects and deselects a bed', () => {
    const { result } = renderEditor();
    act(() => result.current.selectBed(PLACED_ID));
    expect(result.current.selectedId).toBe(PLACED_ID);
    expect(result.current.selectedRotation).toBe(0);
    act(() => result.current.deselectBed());
    expect(result.current.selectedId).toBeNull();
  });

  it('moves and rotates a placed bed, marking the draft dirty', () => {
    const { result } = renderEditor();
    act(() => result.current.moveBed(PLACED_ID, 10, 10));
    expect(result.current.dirty).toBe(true);
    act(() => result.current.rotateBedBy(PLACED_ID, 45));
    act(() => result.current.selectBed(PLACED_ID));
    act(() => result.current.setSelectedRotation(90));
    expect(result.current.selectedRotation).toBe(90);
  });

  it('ignores moves and rotations for unknown beds', () => {
    const { result } = renderEditor();
    act(() => result.current.moveBed('missing', 10, 10));
    act(() => result.current.rotateBedBy('missing', 45));
    expect(result.current.dirty).toBe(false);
  });

  it('places and unplaces beds', () => {
    const { result } = renderEditor();
    act(() => result.current.placeBed(UNPLACED_ID));
    expect(result.current.selectedId).toBe(UNPLACED_ID);
    expect(
      result.current.placedBeds.some((bed) => bed.id === UNPLACED_ID)
    ).toBe(true);
    act(() => result.current.unplaceSelected());
    expect(result.current.selectedId).toBeNull();
  });

  it('renames a bed inline', () => {
    const { result } = renderEditor();
    act(() => result.current.renameBedInline(PLACED_ID, 'Nuevo nombre'));
    expect(
      result.current.placedBeds.find((bed) => bed.id === PLACED_ID)?.name
    ).toBe('Nuevo nombre');
  });

  it('prompts a discard when toggling out of a dirty position mode', () => {
    const { result } = renderEditor();
    act(() => result.current.toggleMode());
    act(() => result.current.moveBed(PLACED_ID, 5, 5));
    act(() => result.current.toggleMode());
    expect(result.current.discardOpen).toBe(true);
    act(() => result.current.cancelDiscard());
    expect(result.current.discardOpen).toBe(false);
  });

  it('confirms a discard, clearing changes and selection', () => {
    const { result } = renderEditor();
    act(() => result.current.selectBed(PLACED_ID));
    act(() => result.current.moveBed(PLACED_ID, 5, 5));
    act(() => result.current.promptDiscard());
    act(() => result.current.confirmDiscard());
    expect(result.current.discardOpen).toBe(false);
    expect(result.current.dirty).toBe(false);
    expect(result.current.selectedId).toBeNull();
  });

  it('discards pending changes without closing a dialog', () => {
    const { result } = renderEditor();
    act(() => result.current.moveBed(PLACED_ID, 5, 5));
    act(() => result.current.discard());
    expect(result.current.dirty).toBe(false);
  });

  it('does not save when there are no pending placements', () => {
    const { result } = renderEditor();
    act(() => result.current.save());
    expect(mockedUpdateLocationLayout).not.toHaveBeenCalled();
  });

  it('does not save when the etag is empty', () => {
    const { result } = renderEditor('');
    act(() => result.current.moveBed(PLACED_ID, 5, 5));
    act(() => result.current.save());
    expect(mockedUpdateLocationLayout).not.toHaveBeenCalled();
  });

  it('saves pending placements through the mutation', async () => {
    mockedUpdateLocationLayout.mockResolvedValueOnce({ layout, etag: '"2"' });
    const { result } = renderEditor();
    act(() => result.current.moveBed(PLACED_ID, 5, 5));
    act(() => result.current.save());
    await waitFor(() => {
      expect(mockedUpdateLocationLayout).toHaveBeenCalledTimes(1);
    });
  });

  it('displays a success toast when layout is saved', async () => {
    const savedLayout = buildLocationLayout({
      placedBeds: [
        buildPlacedBed({
          id: PLACED_ID,
          position: { x: 120, y: 120 },
          rotation: 0
        })
      ],
      unplacedBeds: [buildUnplacedBed({ id: UNPLACED_ID })]
    });
    mockedUpdateLocationLayout.mockResolvedValueOnce({
      layout: savedLayout,
      etag: '"2"'
    });
    const { result } = renderEditor();
    act(() => result.current.moveBed(PLACED_ID, 20, 20));

    act(() => result.current.save());

    await waitFor(() => {
      const toasts = toastStore.getSnapshot();
      expect(toasts).toHaveLength(1);
      expect(toasts[0]).toMatchObject({
        variant: 'success',
        message: 'Cambios guardados.'
      });
    });
  });

  it('displays both success toast and adjustment notice when server adjusts bed positions', async () => {
    mockedUpdateLocationLayout.mockResolvedValueOnce({ layout, etag: '"2"' });
    const { result } = renderEditor();
    act(() => result.current.moveBed(PLACED_ID, 20, 20));

    act(() => result.current.save());

    await waitFor(() => {
      const toasts = toastStore.getSnapshot();
      expect(toasts).toHaveLength(2);
      expect(toasts[0]).toMatchObject({
        variant: 'success',
        message: 'Cambios guardados.'
      });
      expect(toasts[1]).toMatchObject({
        variant: 'info'
      });
    });
  });
});

describe('useLayoutEditor aligning a bed with a turned neighbour', () => {
  const MOVED_ID = '22222222-2222-4222-8222-222222222231';
  const TURNED_ID = '22222222-2222-4222-8222-222222222232';
  const SIDES = [
    { side: 'left', start: { x: 180, y: 60 }, dx: 100, touching: 290 },
    { side: 'right', start: { x: 1400, y: 60 }, dx: -100, touching: 1290 }
  ];

  function renderNeighbours(start: { x: number; y: number }, rotation: number) {
    const neighbours = buildLocationLayout({
      placedBeds: [
        buildPlacedBed({
          id: MOVED_ID,
          position: start,
          width: 600,
          height: 90,
          rotation
        }),
        buildPlacedBed({
          id: TURNED_ID,
          position: { x: 1290, y: 0 },
          width: 500,
          height: 400,
          rotation: 90
        })
      ],
      unplacedBeds: []
    });
    return renderEditor('"1"', neighbours).result;
  }

  function dragAlong(
    result: ReturnType<typeof renderNeighbours>,
    dx: number
  ): void {
    act(() => result.current.toggleGridSnap());
    act(() => result.current.toggleMode());
    act(() => result.current.beginBedDrag(MOVED_ID));
    act(() => result.current.moveBedDrag(dx, 0));
  }

  const movedBed = (result: ReturnType<typeof renderNeighbours>) =>
    result.current.placedBeds.find((bed) => bed.id === MOVED_ID);

  it.each(SIDES)(
    'touches its $side side without turning',
    ({ start, dx, touching }) => {
      const result = renderNeighbours(start, 0);
      dragAlong(result, dx);
      act(() => result.current.endBedDrag());
      expect(movedBed(result)).toMatchObject({
        position: { x: touching, y: 60 },
        rotation: 0
      });
    }
  );

  it('keeps the turn that the grower gave to the bed', () => {
    const result = renderNeighbours({ x: 180, y: 60 }, 5);
    dragAlong(result, 110);
    const bed = movedBed(result);
    expect(bed?.position.x).not.toBe(290);
    expect(bed?.rotation).toBe(5);
  });
});

describe('useLayoutEditor with bed shapes', () => {
  const ROUND_ID = '44444444-4444-4444-8444-444444444441';
  const SQUARE_ID = '44444444-4444-4444-8444-444444444442';
  const shapedLayout = buildLocationLayout({
    placedBeds: [
      buildPlacedBed({
        id: ROUND_ID,
        name: 'Redondo',
        shape: buildCircleShape(),
        width: 60,
        height: 60,
        position: { x: 300, y: 100 },
        rotation: 30
      }),
      buildPlacedBed({
        id: SQUARE_ID,
        name: 'Cuadrado',
        width: 8,
        height: 8,
        position: { x: 100, y: 100 },
        rotation: 0
      })
    ],
    unplacedBeds: []
  });

  function renderShapedEditor() {
    const queryClient = createTestQueryClient();
    const rendered = renderHook(
      () => useLayoutEditor('loc-1', '"1"', shapedLayout),
      {
        wrapper: ({ children }) => (
          <QueryClientProvider client={queryClient}>
            <AuthProvider>
              <ToastProvider>{children}</ToastProvider>
            </AuthProvider>
          </QueryClientProvider>
        )
      }
    );
    act(() => rendered.result.current.toggleGridSnap());
    act(() => rendered.result.current.toggleNeighborSnap());
    return rendered;
  }

  beforeEach(() => {
    vi.clearAllMocks();
    toastStore.clearToasts();
    mockedGetLocationLayout.mockResolvedValue({
      layout: shapedLayout,
      etag: '"2"'
    });
  });

  it('does not rotate a round bed', () => {
    const { result } = renderShapedEditor();

    act(() => result.current.rotateBedBy(ROUND_ID, 90));
    act(() => result.current.selectBed(ROUND_ID));
    act(() => result.current.setSelectedRotation(45));

    expect(result.current.dirty).toBe(false);
  });

  it('marks both beds and blocks saving when a rectangle enters the circle', () => {
    const { result } = renderShapedEditor();

    act(() => result.current.moveBed(SQUARE_ID, 225, 25));
    act(() => result.current.save());

    expect(result.current.overlappingBedIds).toEqual([ROUND_ID, SQUARE_ID]);
    expect(mockedUpdateLocationLayout).not.toHaveBeenCalled();
    expect(toastStore.getSnapshot()[0]).toMatchObject({
      variant: 'error',
      message:
        'Los bancales Redondo, Cuadrado se solapan. Revisa su posición; los cambios siguen pendientes.'
    });
  });

  it('keeps a single conflict toast when saving twice with the same overlap', () => {
    const { result } = renderShapedEditor();

    act(() => result.current.moveBed(SQUARE_ID, 225, 25));
    act(() => result.current.save());
    act(() => result.current.save());

    expect(toastStore.getSnapshot()).toHaveLength(1);
  });

  it('removes the conflict toast once the overlap is gone', () => {
    const { result } = renderShapedEditor();

    act(() => result.current.moveBed(SQUARE_ID, 225, 25));
    act(() => result.current.save());
    act(() => result.current.moveBed(SQUARE_ID, -225, -25));

    expect(result.current.overlappingBedIds).toEqual([]);
    expect(toastStore.getSnapshot()).toEqual([]);
  });

  it('saves a rectangle placed in the free corner of the circle square', async () => {
    mockedUpdateLocationLayout.mockResolvedValueOnce({
      layout: shapedLayout,
      etag: '"2"'
    });
    const { result } = renderShapedEditor();

    act(() => result.current.moveBed(SQUARE_ID, 200, 0));
    act(() => result.current.save());

    expect(result.current.overlappingBedIds).toEqual([]);
    await waitFor(() => {
      expect(mockedUpdateLocationLayout).toHaveBeenCalledTimes(1);
    });
  });

  it('omits the rotation of a round bed whatever its summary says', async () => {
    mockedUpdateLocationLayout.mockResolvedValueOnce({
      layout: shapedLayout,
      etag: '"2"'
    });
    const { result } = renderShapedEditor();

    act(() => result.current.moveBed(ROUND_ID, 0, 200));
    act(() => result.current.save());

    await waitFor(() => {
      expect(mockedUpdateLocationLayout).toHaveBeenCalledWith(
        'loc-1',
        { beds: [{ id: ROUND_ID, position: { x: 300, y: 300 } }] },
        '"1"'
      );
    });
  });
});

describe('useLayoutEditor with greenhouses', () => {
  const NORTH_ID = '66666666-6666-4666-8666-666666666661';
  const SOUTH_ID = '66666666-6666-4666-8666-666666666662';
  const BED_A = '55555555-5555-4555-8555-555555555551';
  const BED_B = '55555555-5555-4555-8555-555555555552';
  const BED_C = '55555555-5555-4555-8555-555555555553';

  function bedAt(id: string, name: string, x: number) {
    return buildPlacedBed({
      id,
      name,
      width: 100,
      height: 50,
      position: { x, y: 20 },
      rotation: 0
    });
  }

  const greenhouseLayout = buildLocationLayout({
    placedBeds: [
      bedAt(BED_A, 'Tomates', 100),
      bedAt(BED_B, 'Lechugas', 250),
      bedAt(BED_C, 'Pepinos', 400)
    ],
    unplacedBeds: [],
    greenhouses: [
      buildGreenhouseSummary({ id: NORTH_ID, name: 'Norte' }),
      buildGreenhouseSummary({
        id: SOUTH_ID,
        name: 'Sur',
        position: { x: 600, y: 0 }
      })
    ]
  });

  function renderGreenhouseEditor() {
    const queryClient = createTestQueryClient();
    const rendered = renderHook(
      () => useLayoutEditor('loc-1', '"1"', greenhouseLayout),
      {
        wrapper: ({ children }) => (
          <QueryClientProvider client={queryClient}>
            <AuthProvider>
              <ToastProvider>{children}</ToastProvider>
            </AuthProvider>
          </QueryClientProvider>
        )
      }
    );
    act(() => rendered.result.current.toggleGridSnap());
    act(() => rendered.result.current.toggleNeighborSnap());
    return rendered;
  }

  beforeEach(() => {
    vi.clearAllMocks();
    toastStore.clearToasts();
    mockedGetLocationLayout.mockResolvedValue({
      layout: greenhouseLayout,
      etag: '"2"'
    });
  });

  it('blocks the save and names the bed and the greenhouse when a bed crosses a wall', () => {
    const { result } = renderGreenhouseEditor();

    act(() => result.current.moveBed(BED_A, 0, -40));
    act(() => result.current.save());

    expect(mockedUpdateLocationLayout).not.toHaveBeenCalled();
    expect(toastStore.getSnapshot()[0]).toMatchObject({
      variant: 'error',
      message:
        'El bancal «Tomates» cruza la pared del invernadero «Norte». Mételo entero dentro o sácalo entero fuera.'
    });
  });

  it('adds how many more conflicts there are after the first message', () => {
    const { result } = renderGreenhouseEditor();

    act(() => result.current.moveBed(BED_A, 0, -40));
    act(() => result.current.moveBed(BED_B, 0, -40));
    act(() => result.current.moveBed(BED_C, 0, -40));
    act(() => result.current.save());

    const [toast] = toastStore.getSnapshot();
    expect(toast?.message).toMatch(/ y 2 conflictos más\.$/);
    expect(mockedUpdateLocationLayout).not.toHaveBeenCalled();
  });

  it('marks both the bed and the greenhouse of a wall crossing', () => {
    const { result } = renderGreenhouseEditor();

    act(() => result.current.moveBed(BED_A, 0, -40));

    expect(result.current.overlappingBedIds).toEqual([BED_A]);
    expect(result.current.conflictingGreenhouseIds).toEqual([NORTH_ID]);
  });

  it('marks both greenhouses of an overlap', () => {
    const { result } = renderGreenhouseEditor();

    act(() => result.current.greenhouse.startDrag(SOUTH_ID));
    act(() => result.current.greenhouse.dragTo(-300, 0));
    act(() => result.current.greenhouse.endDrag());

    expect(result.current.conflictingGreenhouseIds).toHaveLength(2);
    expect(result.current.conflictingGreenhouseIds).toEqual(
      expect.arrayContaining([NORTH_ID, SOUTH_ID])
    );
  });

  it('blocks the save and names both greenhouses when they overlap', () => {
    const { result } = renderGreenhouseEditor();

    act(() => result.current.greenhouse.startDrag(SOUTH_ID));
    act(() => result.current.greenhouse.dragTo(-300, 0));
    act(() => result.current.greenhouse.endDrag());
    act(() => result.current.save());

    expect(mockedUpdateLocationLayout).not.toHaveBeenCalled();
    const [toast] = toastStore.getSnapshot();
    expect(toast?.variant).toBe('error');
    expect(toast?.message).toMatch(
      /^Los invernaderos «(Norte|Sur)» y «(Norte|Sur)» se solapan\./
    );
    expect(toast?.message).toMatch(/ y 1 conflicto más\.$/);
    expect(toast?.message).toContain('Norte');
    expect(toast?.message).toContain('Sur');
  });

  it('saves two greenhouses that only touch', async () => {
    mockedUpdateLocationLayout.mockResolvedValueOnce({
      layout: greenhouseLayout,
      etag: '"2"'
    });
    const { result } = renderGreenhouseEditor();

    act(() => result.current.moveBed(BED_A, 10, 0));
    act(() => result.current.save());

    expect(result.current.conflictingGreenhouseIds).toEqual([]);
    await waitFor(() => {
      expect(mockedUpdateLocationLayout).toHaveBeenCalledTimes(1);
    });
  });

  it('keeps the ids of a server rule conflict marked until the draft changes', async () => {
    mockedUpdateLocationLayout.mockRejectedValueOnce(
      new ApiError('Conflict', 409, {
        conflictType: 'structureBoundary',
        bedId: BED_B,
        greenhouseId: SOUTH_ID
      })
    );
    const { result } = renderGreenhouseEditor();

    act(() => result.current.moveBed(BED_A, 10, 0));
    act(() => result.current.save());

    await waitFor(() => {
      expect(result.current.overlappingBedIds).toContain(BED_B);
    });
    expect(result.current.conflictingGreenhouseIds).toContain(SOUTH_ID);

    act(() => result.current.moveBed(BED_A, 10, 0));

    expect(result.current.overlappingBedIds).toEqual([]);
    expect(result.current.conflictingGreenhouseIds).toEqual([]);
  });

  it('drops the greenhouse selection when the selection is cleared', () => {
    const { result } = renderGreenhouseEditor();

    act(() => result.current.selectGreenhouse(NORTH_ID));
    expect(result.current.selectedGreenhouseId).toBe(NORTH_ID);
    act(() => result.current.deselectBed());

    expect(result.current.selectedGreenhouseId).toBeNull();
  });

  it('keeps the bed and greenhouse selections exclusive', () => {
    const { result } = renderGreenhouseEditor();

    act(() => result.current.selectBed(BED_A));
    act(() => result.current.selectGreenhouse(NORTH_ID));

    expect(result.current.selectedId).toBeNull();
    expect(result.current.selectedGreenhouseId).toBe(NORTH_ID);
  });
});

const HOUSE_ID = 'house-1';
const FREE_HOUSE_ID = 'house-2';
const LOCK: LayoutInteractionEvent = { type: INTERACTION_EVENTS.savingStarted };
const UNLOCK: LayoutInteractionEvent = {
  type: INTERACTION_EVENTS.savePhaseChanged,
  phase: SAVE_PHASES.idle
};

const lockableLayout = buildLocationLayout({
  placedBeds: [
    buildPlacedBed({ id: PLACED_ID, position: { x: 100, y: 100 }, rotation: 0 })
  ],
  unplacedBeds: [buildUnplacedBed({ id: UNPLACED_ID })],
  greenhouses: [
    buildGreenhouseSummary({ id: HOUSE_ID, position: { x: 1000, y: 0 } }),
    buildGreenhouseSummary({ id: FREE_HOUSE_ID, position: null })
  ]
});

function renderLockableEditor() {
  const queryClient = createTestQueryClient();
  return renderHook(
    () => {
      const interaction = useLayoutInteraction(buildPositionState());
      const editor = useLayoutEditor(
        'loc-1',
        '"1"',
        lockableLayout,
        interaction
      );
      return { interaction, editor };
    },
    {
      wrapper: ({ children }) => (
        <QueryClientProvider client={queryClient}>
          <AuthProvider>
            <ToastProvider>{children}</ToastProvider>
          </AuthProvider>
        </QueryClientProvider>
      )
    }
  );
}

function positionsOf({
  placedBeds,
  placedGreenhouses,
  unplacedBeds,
  unplacedGreenhouses
}: LayoutEditor) {
  return { placedBeds, placedGreenhouses, unplacedBeds, unplacedGreenhouses };
}

const selectPlacedBed = (editor: LayoutEditor) => editor.selectBed(PLACED_ID);
const selectHouse = (editor: LayoutEditor) => editor.selectGreenhouse(HOUSE_ID);

const LOCKED_OPERATIONS: readonly {
  readonly name: string;
  readonly prepare?: (editor: LayoutEditor) => void;
  readonly operate: (editor: LayoutEditor) => void;
}[] = [
  { name: 'moves a bed', operate: (e) => e.moveBed(PLACED_ID, 10, 10) },
  { name: 'rotates a bed', operate: (e) => e.rotateBedBy(PLACED_ID, 90) },
  {
    name: 'turns the selected bed',
    prepare: selectPlacedBed,
    operate: (e) => e.setSelectedRotation(90)
  },
  { name: 'places a bed', operate: (e) => e.placeBed(UNPLACED_ID) },
  {
    name: 'takes a bed off the plan',
    prepare: selectPlacedBed,
    operate: (e) => e.unplaceSelected()
  },
  {
    name: 'places several beds',
    operate: (e) =>
      e.placeMany([
        {
          id: UNPLACED_ID,
          placement: { position: { x: 500, y: 0 }, rotation: 0 }
        }
      ])
  },
  { name: 'undoes', operate: (e) => e.undo() },
  { name: 'redoes', operate: (e) => e.redo() },
  { name: 'discards', operate: (e) => e.discard() },
  { name: 'confirms a discard', operate: (e) => e.confirmDiscard() },
  { name: 'asks to discard', operate: (e) => e.promptDiscard() },
  { name: 'leaves the position mode', operate: (e) => e.toggleMode() },
  {
    name: 'drags a bed',
    operate: (e) => {
      e.beginBedDrag(PLACED_ID);
      e.moveBedDrag(30, 0);
      e.endBedDrag();
    }
  },
  {
    name: 'drags a greenhouse',
    operate: (e) => {
      e.greenhouse.startDrag(HOUSE_ID);
      e.greenhouse.dragTo(30, 0);
      e.greenhouse.endDrag();
    }
  },
  {
    name: 'rotates a greenhouse',
    operate: (e) => e.greenhouse.rotate(90, HOUSE_ID)
  },
  {
    name: 'takes a greenhouse off the plan',
    prepare: selectHouse,
    operate: (e) => e.greenhouse.unplace()
  },
  {
    name: 'places a greenhouse',
    operate: (e) => e.greenhouse.place(FREE_HOUSE_ID)
  }
];

describe('useLayoutEditor - locked plan', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    toastStore.clearToasts();
  });

  it.each(LOCKED_OPERATIONS)(
    'changes nothing when it $name',
    ({ prepare, operate }) => {
      const { result } = renderLockableEditor();
      act(() => result.current.editor.greenhouse.rotate(90, HOUSE_ID));
      act(() => result.current.editor.greenhouse.rotate(90, HOUSE_ID));
      act(() => result.current.editor.undo());
      act(() => prepare?.(result.current.editor));
      const before = positionsOf(result.current.editor);
      const { state } = result.current.interaction;
      act(() => result.current.interaction.dispatch(LOCK));

      act(() => operate(result.current.editor));

      const { editor, interaction } = result.current;
      expect(positionsOf(editor)).toEqual(before);
      expect(editor.canUndo).toBe(true);
      expect(editor.canRedo).toBe(true);
      expect(editor.discardOpen).toBe(false);
      act(() => interaction.dispatch(UNLOCK));
      expect(result.current.interaction.state).toEqual(state);
    }
  );

  it('moves one step with the first arrow after the save', () => {
    const { result } = renderLockableEditor();
    act(() => result.current.editor.toggleGridSnap());
    const moveRight = () =>
      act(() => result.current.editor.moveBed(PLACED_ID, 10, 0));
    act(() => result.current.interaction.dispatch(LOCK));
    moveRight();
    moveRight();
    moveRight();
    act(() => result.current.interaction.dispatch(UNLOCK));

    moveRight();

    expect(result.current.editor.placedBeds[0].position).toEqual({
      x: 110,
      y: 100
    });
  });

  it('turns once with the first turn after the save', () => {
    const { result } = renderLockableEditor();
    const turn = () =>
      act(() => result.current.editor.greenhouse.rotate(15, HOUSE_ID));
    act(() => result.current.interaction.dispatch(LOCK));
    turn();
    turn();
    turn();
    act(() => result.current.interaction.dispatch(UNLOCK));

    turn();

    expect(result.current.editor.placedGreenhouses[0].rotation).toBe(15);
    act(() => result.current.editor.undo());
    expect(result.current.editor.dirty).toBe(false);
  });

  it('does not say that a greenhouse has no room during the save', () => {
    const { result } = renderLockableEditor();
    act(() => result.current.interaction.dispatch(LOCK));

    act(() => result.current.editor.greenhouse.place(FREE_HOUSE_ID, '0 0 1 1'));

    expect(toastStore.getSnapshot()).toHaveLength(0);
  });
});
