import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  PLAN_ACTIONS,
  type RequestPlanAction
} from '../../../../../src/pages/locations/LocationLayoutPage/hooks/cropDetails/planActions';
import {
  useLayoutMarqueeSelection,
  type UseLayoutMarqueeSelectionParams
} from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useLayoutMarqueeSelection';
import type { ResolvedBed } from '../../../../../src/components/beds/layout/utils/layoutTypes';
import { buildRectangleShape } from '../../../../fixtures/beds/buildBedShape';
import { buildCropPlacementItem } from '../../../../fixtures/plantInstances/buildPlantInstance';

const BED: ResolvedBed = {
  id: 'bed-1',
  name: 'Bancal',
  width: 200,
  height: 200,
  shape: buildRectangleShape(),
  position: { x: 0, y: 0 },
  rotation: 0
};
const OTHER_BED: ResolvedBed = {
  ...BED,
  id: 'bed-2',
  name: 'Arriate',
  position: { x: 300, y: 0 }
};
const crop = (id: string, x: number, bedId = BED.id) =>
  buildCropPlacementItem({ id, bedId, position: { x, y: 50 } });
const CROPS = [crop('first', 20), crop('second', 100), crop('third', 180)];
const OUTSIDE = { x: 500, y: 500 };

const request = vi.fn<RequestPlanAction>();
const moveCrops = vi.fn();

function setUp(activeBedId: string | null = null) {
  const base: UseLayoutMarqueeSelectionParams = {
    isEnabled: true,
    beds: [BED, OTHER_BED],
    bedsById: new Map([
      [BED.id, BED],
      [OTHER_BED.id, OTHER_BED]
    ]),
    cropsByBed: new Map([
      [BED.id, CROPS],
      [OTHER_BED.id, [crop('other', 100, OTHER_BED.id)]]
    ]),
    activeBedId,
    addCrops: vi.fn(() => []),
    moveCrops,
    removeCrops: vi.fn(),
    onAnnounceError: vi.fn()
  };
  const { result } = renderHook(() =>
    useLayoutMarqueeSelection({ ...base, hold: { isHeld: true, request } })
  );
  act(() => result.current.selectCropIds(new Set(['first'])));
  return result;
}

function requestedIds(): readonly string[][] {
  return request.mock.calls.flatMap(([action]) =>
    action.kind === PLAN_ACTIONS.changeSelection ? [[...action.ids]] : []
  );
}

function runRequestedMoves(): void {
  request.mock.calls.forEach(([action]) => {
    if (action.kind === PLAN_ACTIONS.moveCrops) action.move();
  });
}

describe('useLayoutMarqueeSelection with unapplied data', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('gives the previous selection back and asks for the boxed one on release', () => {
    const result = setUp();
    act(() => result.current.handlePointerDown({ x: 80, y: 10 }));
    act(() => result.current.handlePointerMove({ x: 199, y: 90 }));
    expect([...result.current.selectedCropIds]).toEqual(['second', 'third']);
    expect(request).not.toHaveBeenCalled();

    act(() => result.current.handlePointerUp());

    expect([...result.current.selectedCropIds]).toEqual(['first']);
    expect(result.current.isMarqueeActive).toBe(false);
    expect(requestedIds()).toEqual([['second', 'third']]);
  });

  it('does not ask when the box ends with the same crops', () => {
    const result = setUp();
    act(() => result.current.handlePointerDown({ x: 1, y: 90 }));
    act(() => result.current.handlePointerMove({ x: 50, y: 10 }));

    act(() => result.current.handlePointerUp());

    expect([...result.current.selectedCropIds]).toEqual(['first']);
    expect(request).not.toHaveBeenCalled();
  });

  it.each([
    {
      name: 'asks only for the crop of another bed',
      x: 450,
      asked: [['other']]
    },
    { name: 'asks for nothing in another bed without crops', x: 350, asked: [] }
  ])('$name boxed with shift', ({ x, asked }) => {
    const result = setUp(OTHER_BED.id);
    act(() => result.current.handlePointerDown({ x: 310, y: 10 }, true));
    act(() => result.current.handlePointerMove({ x, y: 90 }, true));
    expect(request).not.toHaveBeenCalled();

    act(() => result.current.handlePointerUp());

    expect([...result.current.selectedCropIds]).toEqual(['first']);
    expect(requestedIds()).toEqual(asked);
  });

  it('asks for the selection of another crop and for its move on release', () => {
    const result = setUp();
    act(() =>
      result.current.handlePointerDown({ x: 100, y: 50 }, false, 'second')
    );
    act(() => result.current.handlePointerMove({ x: 100, y: 120 }));

    act(() => result.current.handlePointerUp());

    expect(moveCrops).not.toHaveBeenCalled();
    expect(request.mock.calls.map(([{ kind }]) => kind)).toEqual([
      PLAN_ACTIONS.changeSelection,
      PLAN_ACTIONS.moveCrops
    ]);
    runRequestedMoves();
    expect(moveCrops).toHaveBeenCalledTimes(1);
    expect([...result.current.selectedCropIds]).toEqual(['first']);
    expect(requestedIds()).toEqual([['second']]);
  });

  it('asks only to move the selected crop', () => {
    const result = setUp();
    act(() => result.current.handlePointerDown({ x: 20, y: 50 }));
    act(() => result.current.handlePointerMove({ x: 20, y: 120 }));

    act(() => result.current.handlePointerUp());

    runRequestedMoves();
    expect(moveCrops).toHaveBeenCalledTimes(1);
    expect(requestedIds()).toEqual([]);
  });

  it('waits for the release after a press outside', () => {
    const result = setUp();
    act(() => result.current.handlePointerDown(OUTSIDE));
    expect(request).not.toHaveBeenCalled();

    act(() => result.current.handlePointerUp());

    expect([...result.current.selectedCropIds]).toEqual(['first']);
    expect(requestedIds()).toEqual([[]]);
  });

  it('forgets a press outside once it is released', () => {
    const result = setUp();
    act(() => result.current.handlePointerDown(OUTSIDE));
    act(() => result.current.handlePointerUp());
    request.mockClear();

    act(() => result.current.handlePointerDown({ x: 80, y: 10 }));
    act(() => result.current.handlePointerMove({ x: 199, y: 90 }));
    act(() => result.current.handlePointerUp());

    expect(requestedIds()).toEqual([['second', 'third']]);
  });

  it('asks once for another crop and never for the same one', () => {
    const result = setUp();
    act(() => result.current.selectSingleCrop('first'));
    expect(request).not.toHaveBeenCalled();

    act(() => result.current.selectSingleCrop('second'));
    act(() => result.current.toggleCropSelection('third'));

    expect(requestedIds()).toEqual([['second'], ['first', 'third']]);
    expect([...result.current.selectedCropIds]).toEqual(['first']);
  });
});
