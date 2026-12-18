import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type {
  ResolvedBed,
  ResolvedGreenhouse
} from '../../../../../src/components/beds/layout/utils/layoutTypes';
import type { BedViewportState } from '../../../../../src/components/beds/visualizer/hooks/useBedViewport';
import { useLayoutFitToView } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useLayoutFitToView';

const VIEW_BOX = '0 0 1000 1000';

const BED = {
  id: 'bed',
  name: 'R1',
  shape: { kind: 'rectangle' },
  width: 100,
  height: 100,
  position: { x: 0, y: 0 },
  rotation: 0
} as unknown as ResolvedBed;

const GREENHOUSE: ResolvedGreenhouse = {
  id: 'gh',
  name: 'Norte',
  width: 400,
  height: 400,
  position: { x: 900, y: 100 },
  rotation: 0
};

function fakeViewport() {
  return {
    fitToBounds: vi.fn(),
    animateTo: vi.fn()
  } as unknown as BedViewportState & {
    fitToBounds: ReturnType<typeof vi.fn>;
    animateTo: ReturnType<typeof vi.fn>;
  };
}

describe('useLayoutFitToView', () => {
  it('frames placed greenhouses together with the beds on first load', () => {
    const viewport = fakeViewport();

    renderHook(() =>
      useLayoutFitToView(viewport, [BED], VIEW_BOX, undefined, [GREENHOUSE])
    );

    expect(viewport.fitToBounds).toHaveBeenCalledWith(
      { minX: 0, minY: 0, maxX: 1300, maxY: 500 },
      VIEW_BOX,
      expect.any(Number)
    );
  });

  it('frames a layout that only has greenhouses on first load', () => {
    const viewport = fakeViewport();

    renderHook(() =>
      useLayoutFitToView(viewport, [], VIEW_BOX, undefined, [GREENHOUSE])
    );

    expect(viewport.fitToBounds).toHaveBeenCalledWith(
      { minX: 900, minY: 100, maxX: 1300, maxY: 500 },
      VIEW_BOX,
      expect.any(Number)
    );
  });

  it('includes greenhouses when the fit button frames everything', () => {
    const viewport = fakeViewport();
    const { result } = renderHook(() =>
      useLayoutFitToView(viewport, [BED], VIEW_BOX, undefined, [GREENHOUSE])
    );

    act(() => result.current());

    const target = viewport.animateTo.mock.calls[0]?.[0] as {
      readonly zoom: number;
    };
    expect(target.zoom).toBeCloseTo((1000 / 1300) * 0.85, 3);
  });
});
