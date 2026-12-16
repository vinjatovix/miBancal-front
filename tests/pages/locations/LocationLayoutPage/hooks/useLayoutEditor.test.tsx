import { QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useLayoutEditor } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useLayoutEditor';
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

function renderEditor(etag = '"1"') {
  const queryClient = createTestQueryClient();
  return renderHook(() => useLayoutEditor('loc-1', etag, layout), {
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
        message: 'Disposición guardada.'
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
        message: 'Disposición guardada.'
      });
      expect(toasts[1]).toMatchObject({
        variant: 'info'
      });
    });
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
