import { act, renderHook } from '@testing-library/react';
import { useCallback, useMemo, useState } from 'react';
import { beforeEach, describe, expect, it } from 'vitest';

import type {
  DraftPlacement,
  GreenhouseMeta,
  ResolvedBed,
  ResolvedGreenhouse
} from '../../../../../src/components/beds/layout/utils/layoutTypes';
import { revertPlacementAction } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/layoutPlacementRevert';
import { useGreenhouseEditing } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useGreenhouseEditing';
import { useLayoutDraft } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useLayoutDraft';
import { useLayoutEditHistory } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useLayoutEditHistory';
import { toastStore } from '../../../../../src/shared/toast/toastStore';
import { buildRectangleShape } from '../../../../fixtures/beds/buildBedShape';

const SERVER = new Map<string, DraftPlacement>([
  ['gh', { position: { x: 0, y: 0 }, rotation: 0 }],
  ['in-1', { position: { x: 30, y: 30 }, rotation: 0 }],
  ['in-2', { position: { x: 210, y: 60 }, rotation: 0 }],
  ['in-3', { position: { x: 390, y: 150 }, rotation: 0 }],
  ['out', { position: { x: 900, y: 900 }, rotation: 0 }],
  ['swept', { position: { x: -200, y: 400 }, rotation: 0 }],
  ['empty', { position: { x: 2000, y: 0 }, rotation: 0 }],
  ['free', { position: null, rotation: 0 }],
  ['turned', { position: null, rotation: 90 }]
]);

const GREENHOUSE_SIZE = { width: 600, height: 300 };
const BED_IDS = ['in-1', 'in-2', 'in-3', 'out', 'swept'];

const METAS: ReadonlyMap<string, GreenhouseMeta> = new Map([
  ['gh', { id: 'gh', name: 'Norte', ...GREENHOUSE_SIZE }],
  ['empty', { id: 'empty', name: 'Vacío', ...GREENHOUSE_SIZE }],
  ['free', { id: 'free', name: 'Libre', ...GREENHOUSE_SIZE }],
  ['turned', { id: 'turned', name: 'Girado', ...GREENHOUSE_SIZE }]
]);

const getServer = (id: string): DraftPlacement =>
  SERVER.get(id) ?? { position: null, rotation: 0 };

function useHarness(options: { readonly blocked?: boolean } = {}) {
  const draft = useLayoutDraft(getServer);
  const [selectedGreenhouseId, setSelectedGreenhouseId] = useState<
    string | null
  >(null);
  const current = useCallback(
    (id: string) => draft.placements.get(id) ?? getServer(id),
    [draft.placements]
  );
  const history = useLayoutEditHistory({
    onRevert: (action) =>
      revertPlacementAction(action, {
        placeMany: draft.placeMany,
        current
      })
  });
  const placedBeds = useMemo<readonly ResolvedBed[]>(
    () =>
      BED_IDS.map((id) => {
        const placement = current(id);
        return {
          id,
          name: id,
          width: 100,
          height: 50,
          shape: buildRectangleShape(),
          position: placement.position ?? { x: 0, y: 0 },
          rotation: placement.rotation
        };
      }),
    [current]
  );
  const placedGreenhouses = useMemo<readonly ResolvedGreenhouse[]>(
    () =>
      [...METAS.values()].flatMap((meta) => {
        const placement = current(meta.id);
        return placement.position
          ? [
              {
                ...meta,
                position: placement.position,
                rotation: placement.rotation
              }
            ]
          : [];
      }),
    [current]
  );
  const blockers = options.blocked
    ? [
        {
          id: 'wall',
          name: 'Muro',
          width: 8e6,
          height: 8e6,
          position: { x: -4e6, y: -4e6 },
          rotation: 0
        }
      ]
    : [];
  const editing = useGreenhouseEditing({
    placedBeds,
    placedGreenhouses: [...placedGreenhouses, ...blockers],
    greenhouseMetas: METAS,
    viewBox: '0 0 1000 800',
    gridSnapEnabled: true,
    selectedGreenhouseId,
    selectGreenhouse: setSelectedGreenhouseId,
    currentPlacement: current,
    placeMany: draft.placeMany,
    pushHistory: history.push
  });
  return { draft, history, editing, current, selectedGreenhouseId };
}

describe('useGreenhouseEditing', () => {
  beforeEach(() => toastStore.clearToasts());

  it('moves the greenhouse and the beds inside by the same snapped distance', () => {
    const { result } = renderHook(() => useHarness());
    act(() => result.current.editing.startDrag('gh'));
    act(() => result.current.editing.dragTo(44, 17));
    act(() => result.current.editing.endDrag());
    const { current } = result.current;
    expect(current('gh').position).toEqual({ x: 30, y: 30 });
    expect(current('in-1').position).toEqual({ x: 60, y: 60 });
    expect(current('in-2').position).toEqual({ x: 240, y: 90 });
    expect(current('in-3').position).toEqual({ x: 420, y: 180 });
    expect(current('out').position).toEqual({ x: 900, y: 900 });
  });

  it('accumulates raw movement across moves before snapping', () => {
    const { result } = renderHook(() => useHarness());
    act(() => result.current.editing.startDrag('gh'));
    act(() => result.current.editing.dragTo(10, 0));
    act(() => result.current.editing.dragTo(10, 0));
    act(() => result.current.editing.dragTo(10, 0));
    act(() => result.current.editing.endDrag());
    expect(result.current.current('gh').position).toEqual({ x: 30, y: 0 });
    expect(result.current.current('in-1').position).toEqual({ x: 60, y: 30 });
  });

  it('moves only an empty greenhouse dragged over beds', () => {
    const { result } = renderHook(() => useHarness());
    act(() => result.current.editing.startDrag('empty'));
    act(() => result.current.editing.dragTo(-1100, 900));
    act(() => result.current.editing.endDrag());
    expect(result.current.current('empty').position).toEqual({
      x: 900,
      y: 900
    });
    expect(result.current.current('out').position).toEqual({ x: 900, y: 900 });
    expect(result.current.current('in-1').position).toEqual({ x: 30, y: 30 });
  });

  it('turns the greenhouse and its beds around the origin corner', () => {
    const { result } = renderHook(() => useHarness());
    act(() => result.current.editing.rotate(90, 'gh'));
    const { current } = result.current;
    expect(current('gh')).toEqual({ position: { x: 0, y: 0 }, rotation: 90 });
    expect(current('in-1').rotation).toBe(90);
    expect(current('in-1').position).toEqual({ x: -30, y: 30 });
    expect(current('out')).toEqual(SERVER.get('out'));
  });

  describe('turning one degree per key press', () => {
    function turn(
      result: { current: ReturnType<typeof useHarness> },
      delta: number,
      times: number
    ) {
      for (let step = 0; step < times; step += 1) {
        act(() => result.current.editing.rotate(delta, 'gh'));
      }
    }

    it('keeps the beds it held when the turn started and leaves the swept bed', () => {
      const { result } = renderHook(() => useHarness());

      turn(result, 1, 90);
      turn(result, -1, 90);

      const { current } = result.current;
      expect(current('gh')).toEqual(SERVER.get('gh'));
      expect(current('swept')).toEqual(SERVER.get('swept'));
      expect(current('in-1')).toEqual(SERVER.get('in-1'));
      expect(result.current.draft.dirty).toBe(false);
    });

    it('takes the swept bed on the first turn after another selection', () => {
      const { result } = renderHook(() => useHarness());
      turn(result, 1, 90);

      act(() => result.current.editing.surfaceTap({ x: 2100, y: 100 }));
      act(() => result.current.editing.surfaceTap({ x: -100, y: 100 }));
      turn(result, -1, 90);

      expect(result.current.current('swept').position).not.toEqual(
        SERVER.get('swept')?.position
      );
    });
  });

  it('turns one degree clockwise the selected greenhouse and its bed', () => {
    const { result } = renderHook(() => useHarness());
    act(() => result.current.editing.startDrag('gh'));
    act(() => result.current.editing.endDrag());
    act(() => result.current.editing.rotate(1));
    expect(result.current.current('gh').rotation).toBe(1);
    expect(result.current.current('in-1').rotation).toBe(1);
  });

  it('turns an empty greenhouse whose corner does not move and records it', () => {
    const { result } = renderHook(() => useHarness());
    act(() => result.current.editing.rotate(90, 'empty'));
    expect(result.current.current('empty')).toEqual({
      position: { x: 2000, y: 0 },
      rotation: 90
    });
    expect(result.current.draft.dirty).toBe(true);
    expect(result.current.history.entries).toHaveLength(1);
    act(() => result.current.history.undo());
    expect(result.current.current('empty')).toEqual(SERVER.get('empty'));
  });

  it('undoes a whole drag with one undo call', () => {
    const { result } = renderHook(() => useHarness());
    act(() => result.current.editing.startDrag('gh'));
    act(() => result.current.editing.dragTo(60, 60));
    act(() => result.current.editing.dragTo(30, 30));
    act(() => result.current.editing.endDrag());
    expect(result.current.history.entries).toHaveLength(1);
    act(() => result.current.history.undo());
    for (const id of ['gh', 'in-1', 'in-2', 'in-3', 'out']) {
      expect(result.current.current(id)).toEqual(SERVER.get(id));
    }
    act(() => result.current.history.redo());
    expect(result.current.current('gh').position).toEqual({ x: 90, y: 90 });
    expect(result.current.current('in-3').position).toEqual({ x: 480, y: 240 });
  });

  it('does not push history for a drag that ends where it started', () => {
    const { result } = renderHook(() => useHarness());
    act(() => result.current.editing.startDrag('gh'));
    act(() => result.current.editing.endDrag());
    expect(result.current.history.entries).toHaveLength(0);
    expect(result.current.draft.dirty).toBe(false);
  });

  it('unplaces only the greenhouse and keeps its beds placed', () => {
    const { result } = renderHook(() => useHarness());
    act(() => result.current.editing.startDrag('gh'));
    act(() => result.current.editing.endDrag());
    act(() => result.current.editing.unplace());
    expect(result.current.current('gh').position).toBeNull();
    expect(result.current.current('in-1')).toEqual(SERVER.get('in-1'));
    expect(result.current.selectedGreenhouseId).toBeNull();
    act(() => result.current.history.undo());
    expect(result.current.current('gh')).toEqual(SERVER.get('gh'));
  });

  it('keeps the rotation of a turned greenhouse when it leaves the plan', () => {
    const { result } = renderHook(() => useHarness());
    act(() => result.current.editing.startDrag('gh'));
    act(() => result.current.editing.endDrag());
    act(() => result.current.editing.rotate(90));
    act(() => result.current.editing.unplace());
    expect(result.current.current('gh')).toEqual({
      position: null,
      rotation: 90
    });
    act(() => result.current.history.undo());
    expect(result.current.current('gh')).toEqual({
      position: { x: 0, y: 0 },
      rotation: 90
    });
  });

  it('places an unplaced greenhouse in a free spot and selects it', () => {
    const { result } = renderHook(() => useHarness());
    act(() => result.current.editing.place('free'));
    const { position } = result.current.current('free');
    expect(position).not.toBeNull();
    expect(result.current.selectedGreenhouseId).toBe('free');
    expect(result.current.history.canUndo).toBe(true);
  });

  it('places a greenhouse in the middle of the visible area keeping its turn', () => {
    const { result } = renderHook(() => useHarness());
    act(() => result.current.editing.place('turned', '2000 2000 1000 800'));
    const { position, rotation } = result.current.current('turned');
    expect(rotation).toBe(90);
    expect(position?.x).toBeCloseTo(2650, 6);
    expect(position?.y).toBeCloseTo(2100, 6);
  });

  it('leaves everything unchanged when there is no free spot', () => {
    const { result } = renderHook(() => useHarness({ blocked: true }));
    act(() => result.current.editing.place('free'));
    expect(result.current.current('free').position).toBeNull();
    expect(result.current.history.canUndo).toBe(false);
    expect(result.current.draft.dirty).toBe(false);
    expect(result.current.selectedGreenhouseId).toBeNull();
    expect(toastStore.getSnapshot().map((toast) => toast.message)).toEqual([
      'No hay hueco libre para el invernadero Libre.'
    ]);
  });

  it('selects the greenhouse containing a tapped point and deselects elsewhere', () => {
    const { result } = renderHook(() => useHarness());
    act(() => result.current.editing.surfaceTap({ x: 300, y: 150 }));
    expect(result.current.selectedGreenhouseId).toBe('gh');
    act(() => result.current.editing.surfaceTap({ x: 5000, y: 5000 }));
    expect(result.current.selectedGreenhouseId).toBeNull();
  });

  it('hit-tests the rotated outline of a turned greenhouse', () => {
    const { result } = renderHook(() => useHarness());
    act(() => result.current.editing.rotate(90, 'gh'));
    act(() => result.current.editing.surfaceTap({ x: 300, y: 150 }));
    expect(result.current.selectedGreenhouseId).toBeNull();
    act(() => result.current.editing.surfaceTap({ x: -100, y: 300 }));
    expect(result.current.selectedGreenhouseId).toBe('gh');
  });
});
