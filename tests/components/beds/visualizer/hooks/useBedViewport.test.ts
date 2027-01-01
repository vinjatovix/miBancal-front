import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import {
  useBedViewport,
  type BedViewportState
} from '../../../../../src/components/beds/visualizer/hooks/useBedViewport';

function scaledSvg(a: number, d: number): SVGSVGElement {
  return {
    getScreenCTM: () => ({ a, d }),
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 })
  } as unknown as SVGSVGElement;
}

function zoomTimes(
  result: { readonly current: BedViewportState },
  svg: SVGSVGElement,
  times: number,
  factor: number
): void {
  act(() => {
    for (let i = 0; i < times; i++) {
      result.current.zoomAtPoint(svg, factor, 600, 300);
    }
  });
}

describe('useBedViewport', () => {
  it('initializes with default scale of 1 and zero pan offset', () => {
    const { result } = renderHook(() => useBedViewport());

    expect(result.current.zoom).toBe(1);
    expect(result.current.panX).toBe(0);
    expect(result.current.panY).toBe(0);
  });

  it('increases zoom level on zoomIn', () => {
    const { result } = renderHook(() => useBedViewport());

    act(() => {
      result.current.zoomIn();
    });

    expect(result.current.zoom).toBeGreaterThan(1);
  });

  it('decreases zoom level on zoomOut', () => {
    const { result } = renderHook(() => useBedViewport());

    act(() => {
      result.current.zoomOut();
    });

    expect(result.current.zoom).toBeLessThan(1);
  });

  it('keeps the plan point at the centre of the view fixed on zoomIn and zoomOut', () => {
    const { result } = renderHook(() => useBedViewport());

    act(() => result.current.setMaxZoom(40));
    act(() => {
      result.current.animateTo({ zoom: 8, panX: -400, panY: 240 }, 0);
    });
    act(() => result.current.zoomIn());

    expect(result.current.zoom).toBe(10);
    expect(result.current.panX).toBeCloseTo(-500, 5);
    expect(result.current.panY).toBeCloseTo(300, 5);

    act(() => result.current.zoomOut());

    expect(result.current.zoom).toBe(8);
    expect(result.current.panX).toBeCloseTo(-400, 5);
    expect(result.current.panY).toBeCloseTo(240, 5);
  });

  it('scales the pan only as much as the zoom moves when the maximum caps it', () => {
    const { result } = renderHook(() => useBedViewport());

    act(() => result.current.setMaxZoom(9));
    act(() => {
      result.current.animateTo({ zoom: 8, panX: -400, panY: 240 }, 0);
    });
    act(() => {
      result.current.zoomIn();
      result.current.zoomIn();
    });

    expect(result.current.zoom).toBe(9);
    expect(result.current.panX).toBeCloseTo(-450, 5);
    expect(result.current.panY).toBeCloseTo(270, 5);
  });

  it('clamps zoom level to maximum bound of 5.0', () => {
    const { result } = renderHook(() => useBedViewport());

    act(() => {
      for (let i = 0; i < 15; i++) {
        result.current.zoomIn();
      }
    });

    expect(result.current.zoom).toBe(5);
  });

  it('lets zoomIn reach a raised maximum zoom', () => {
    const { result } = renderHook(() => useBedViewport());

    act(() => result.current.setMaxZoom(12));
    act(() => {
      for (let i = 0; i < 30; i++) {
        result.current.zoomIn();
      }
    });

    expect(result.current.zoom).toBe(12);
  });

  it('caps the zoom at a point at the raised maximum and then stays still', () => {
    const { result } = renderHook(() => useBedViewport());
    const svg = scaledSvg(1, 1);

    act(() => result.current.setMaxZoom(8));
    zoomTimes(result, svg, 60, 1.25);

    expect(result.current.zoom).toBe(8);
    const { panX, panY } = result.current;

    zoomTimes(result, svg, 1, 1.25);

    expect(result.current).toMatchObject({ zoom: 8, panX, panY });
  });

  it('stops the zoom at a point at the minimum', () => {
    const { result } = renderHook(() => useBedViewport());

    zoomTimes(result, scaledSvg(1, 1), 60, 0.8);

    expect(result.current.zoom).toBe(0.25);
  });

  it('keeps the plan point under the pointer when the plan is not at scale 1', () => {
    const { result } = renderHook(() => useBedViewport());
    const svg = scaledSvg(2, 2);

    zoomTimes(result, svg, 1, 1.25);
    expect(result.current).toMatchObject({ zoom: 1.25, panX: -25, panY: 0 });

    zoomTimes(result, svg, 1, 1.25);
    expect(result.current).toMatchObject({
      zoom: 1.5625,
      panX: -56.25,
      panY: 0
    });
  });

  it.each([1, 4])(
    'pans as many screen pixels as asked with the zoom at %s',
    (zoom) => {
      const { result } = renderHook(() => useBedViewport());
      act(() => result.current.animateTo({ zoom, panX: 0, panY: 0 }, 0));

      act(() => result.current.panByPixels(scaledSvg(2, 4), 60, 40));

      expect(result.current).toMatchObject({ zoom, panX: 30, panY: 10 });
    }
  );

  it.each<readonly [string, (viewport: BedViewportState) => void]>([
    [
      'panning by pixels',
      (viewport) => viewport.panByPixels(scaledSvg(1, 1), 10, 10)
    ],
    [
      'zooming at a point',
      (viewport) => viewport.zoomAtPoint(scaledSvg(1, 1), 1.1, 400, 300)
    ]
  ])('stops a running animation when %s', (_case, gesture) => {
    vi.useFakeTimers();
    try {
      const { result } = renderHook(() => useBedViewport());
      act(() => {
        result.current.animateTo({ zoom: 4, panX: 500, panY: 500 }, 200);
      });
      act(() => vi.advanceTimersByTime(100));
      act(() => gesture(result.current));
      const { zoom, panX, panY } = result.current;

      act(() => vi.advanceTimersByTime(500));

      expect(panX).toBeGreaterThan(0);
      expect(panX).toBeLessThan(500);
      expect(result.current).toMatchObject({ zoom, panX, panY });
    } finally {
      vi.useRealTimers();
    }
  });

  it('brings the zoom down when the maximum drops below it', () => {
    const { result } = renderHook(() => useBedViewport());

    act(() => result.current.setMaxZoom(10));
    act(() => {
      for (let i = 0; i < 30; i++) {
        result.current.zoomIn();
      }
    });
    act(() => result.current.setMaxZoom(6));

    expect(result.current.zoom).toBe(6);
  });

  it('clamps zoom level to minimum bound of 0.25', () => {
    const { result } = renderHook(() => useBedViewport());

    act(() => {
      for (let i = 0; i < 15; i++) {
        result.current.zoomOut();
      }
    });

    expect(result.current.zoom).toBe(0.25);
  });

  it('resets zoom and pan offset on resetZoom', () => {
    const { result } = renderHook(() => useBedViewport());

    act(() => {
      result.current.zoomIn();
      result.current.panBy(50, -30);
      result.current.resetZoom();
    });

    expect(result.current.zoom).toBe(1);
    expect(result.current.panX).toBe(0);
    expect(result.current.panY).toBe(0);
  });

  it('updates pan offset when panBy is called', () => {
    const { result } = renderHook(() => useBedViewport());

    act(() => {
      result.current.panBy(40, 25);
    });

    expect(result.current.panX).toBe(40);
    expect(result.current.panY).toBe(25);
  });

  it('computes zoomPercent as rounded percentage of zoom', () => {
    const { result } = renderHook(() => useBedViewport());

    expect(result.current.zoomPercent).toBe(100);
  });

  it('animates smoothly to target coordinates with animateTo', () => {
    vi.useFakeTimers();
    try {
      const { result } = renderHook(() => useBedViewport());

      act(() => {
        result.current.animateTo({ zoom: 2, panX: 100, panY: 50 }, 200);
      });

      act(() => {
        vi.advanceTimersByTime(250);
      });

      expect(result.current.zoom).toBe(2);
      expect(result.current.panX).toBe(100);
      expect(result.current.panY).toBe(50);
    } finally {
      vi.useRealTimers();
    }
  });

  function createMockSvg(): SVGSVGElement {
    return {
      setPointerCapture: () => {},
      hasPointerCapture: () => true,
      releasePointerCapture: () => {},
      getBoundingClientRect: () => ({
        left: 0,
        top: 0,
        width: 800,
        height: 600,
        right: 800,
        bottom: 600
      })
    } as unknown as SVGSVGElement;
  }

  function pointer(
    svg: SVGSVGElement,
    pointerId: number,
    clientX: number,
    clientY: number
  ): React.PointerEvent<SVGSVGElement> {
    return {
      pointerId,
      pointerType: 'touch',
      clientX,
      clientY,
      currentTarget: svg
    } as unknown as React.PointerEvent<SVGSVGElement>;
  }

  it('centers pinch zoom on the midpoint of the two pointers', () => {
    const { result } = renderHook(() => useBedViewport());
    const svg = createMockSvg();

    act(() => {
      result.current.onPointerDown(pointer(svg, 1, 500, 300));
      result.current.onPointerDown(pointer(svg, 2, 700, 300));
    });
    act(() => {
      result.current.onPointerMove(pointer(svg, 1, 480, 300));
    });
    act(() => {
      result.current.onPointerMove(pointer(svg, 2, 720, 300));
    });

    expect(result.current.zoom).toBeCloseTo(1.2, 1);
    expect(result.current.panX).toBeLessThan(-10);
  });

  it('pans the plan when two fingers drag without changing the distance', () => {
    const { result } = renderHook(() => useBedViewport());
    const svg = createMockSvg();

    act(() => {
      result.current.onPointerDown(pointer(svg, 1, 300, 300));
      result.current.onPointerDown(pointer(svg, 2, 500, 300));
    });
    act(() => {
      result.current.onPointerMove(pointer(svg, 1, 350, 300));
    });
    act(() => {
      result.current.onPointerMove(pointer(svg, 2, 550, 300));
    });

    expect(result.current.zoom).toBeCloseTo(1, 1);
    expect(result.current.panX).toBeCloseTo(50, 0);
  });

  it.each([
    { scale: 0.5, zoomed: 'a plan drawn smaller than the screen units' },
    { scale: 1, zoomed: 'a plan at scale 1' },
    { scale: 2.5, zoomed: 'a plan drawn larger than the screen units' }
  ])(
    'keeps the plan point between the fingers under them in $zoomed',
    ({ scale }) => {
      const { result } = renderHook(() => useBedViewport());
      const svg = {
        ...createMockSvg(),
        getScreenCTM: () => ({ a: scale, d: scale }),
        getBoundingClientRect: () => ({
          left: 0,
          top: 0,
          width: 800,
          height: 600
        })
      } as unknown as SVGSVGElement;
      const planPointAt = (clientX: number, clientY: number) => {
        const { zoom, panX, panY } = result.current;
        return {
          x: ((clientX - 400) / scale - panX) / zoom,
          y: ((clientY - 300) / scale - panY) / zoom
        };
      };
      const before = planPointAt(600, 400);

      act(() => {
        result.current.onPointerDown(pointer(svg, 1, 550, 400));
        result.current.onPointerDown(pointer(svg, 2, 650, 400));
      });
      for (const step of [1, 2, 3, 4]) {
        act(() => {
          result.current.onPointerMove(
            pointer(svg, 1, 550 - 30 * step, 400 - 20 * step)
          );
        });
        act(() => {
          result.current.onPointerMove(
            pointer(svg, 2, 650 + 10 * step, 400 - 20 * step)
          );
        });
      }

      const after = planPointAt(560, 320);
      expect(result.current.zoom).toBeGreaterThan(2);
      expect(Math.abs(after.x - before.x)).toBeLessThan(0.5);
      expect(Math.abs(after.y - before.y)).toBeLessThan(0.5);
    }
  );

  it('pans with one finger when an earlier touch never reported its release', () => {
    const { result } = renderHook(() => useBedViewport());
    const svg = createMockSvg();

    act(() => {
      result.current.onPointerDown(pointer(svg, 1, 200, 300));
    });
    act(() => {
      result.current.onPointerDown({
        ...pointer(svg, 2, 500, 300),
        isPrimary: true
      });
    });
    act(() => {
      result.current.onPointerMove(pointer(svg, 2, 560, 300));
    });

    expect(result.current.zoom).toBe(1);
    expect(result.current.panX).toBeCloseTo(60, 5);
  });

  it('does not resume an abandoned pinch after a new primary touch', () => {
    const { result } = renderHook(() => useBedViewport());
    const svg = createMockSvg();

    act(() => {
      result.current.onPointerDown(pointer(svg, 1, 400, 300));
      result.current.onPointerDown(pointer(svg, 2, 600, 300));
    });
    act(() => {
      result.current.onPointerMove(pointer(svg, 2, 700, 300));
    });
    const zoomAfterPinch = result.current.zoom;

    act(() => {
      result.current.onPointerDown({
        ...pointer(svg, 3, 500, 300),
        isPrimary: true
      });
    });
    act(() => {
      result.current.onPointerMove(pointer(svg, 4, 900, 300));
    });

    expect(result.current.zoom).toBe(zoomAfterPinch);
  });

  it('zooms towards the given screen point', () => {
    const { result } = renderHook(() => useBedViewport());
    const mockSvg = {
      getBoundingClientRect: () => ({
        left: 0,
        top: 0,
        width: 800,
        height: 600,
        right: 800,
        bottom: 600
      })
    } as unknown as SVGSVGElement;

    act(() => {
      result.current.zoomAtPoint(mockSvg, 1.1, 600, 300);
    });

    expect(result.current.zoom).toBeCloseTo(1.1, 4);
    expect(result.current.panX).toBeCloseTo(-20, 1);
  });

  it('scales single-pointer drag deltas from screen pixels to user units via the screen CTM', () => {
    const { result } = renderHook(() => useBedViewport());
    const svg = {
      setPointerCapture: () => {},
      hasPointerCapture: () => true,
      releasePointerCapture: () => {},
      getScreenCTM: () => ({ a: 2, d: 4 })
    } as unknown as SVGSVGElement;

    act(() => {
      result.current.onPointerDown(pointer(svg, 1, 100, 100));
    });
    act(() => {
      result.current.onPointerMove(pointer(svg, 1, 160, 140));
    });

    expect(result.current.panX).toBeCloseTo(30, 5);
    expect(result.current.panY).toBeCloseTo(10, 5);
  });

  it('falls back to raw screen deltas when the screen CTM is unavailable', () => {
    const { result } = renderHook(() => useBedViewport());
    const svg = createMockSvg();

    act(() => {
      result.current.onPointerDown(pointer(svg, 1, 100, 100));
    });
    act(() => {
      result.current.onPointerMove(pointer(svg, 1, 160, 140));
    });

    expect(result.current.panX).toBeCloseTo(60, 5);
    expect(result.current.panY).toBeCloseTo(40, 5);
  });
});
