import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  clientPointToGlobal,
  layoutMaxZoom,
  projectLayoutBox,
  projectLayoutPoint,
  viewBoxPixelScale,
  type LayoutProjection
} from '../../../../../src/components/beds/layout/utils/layoutScreenProjection';

function projection(
  overrides: Partial<LayoutProjection> = {}
): LayoutProjection {
  return {
    viewBox: '0 0 400 300',
    size: { width: 800, height: 900 },
    zoom: 1,
    panX: 0,
    panY: 0,
    ...overrides
  };
}

describe('viewBoxPixelScale', () => {
  it('uses the smaller ratio, like preserveAspectRatio meet', () => {
    expect(viewBoxPixelScale('0 0 400 300', { width: 800, height: 900 })).toBe(
      2
    );
  });

  it.each([
    ['', { width: 800, height: 900 }],
    ['0 0 400', { width: 800, height: 900 }],
    ['0 0 0 300', { width: 800, height: 900 }],
    ['0 0 400 300', { width: 0, height: 900 }],
    ['0 0 400 300', { width: 800, height: 0 }]
  ])('returns 0 for viewBox "%s" and an invalid size', (viewBox, size) => {
    expect(viewBoxPixelScale(viewBox, size)).toBe(0);
  });
});

describe('projectLayoutPoint', () => {
  it('projects a point with zoom 1 and no pan, centring the letterbox', () => {
    expect(projectLayoutPoint({ x: 100, y: 50 }, projection())).toEqual({
      x: 200,
      y: 250
    });
  });

  it('applies the zoom around the viewBox centre and the pan in plan units', () => {
    expect(
      projectLayoutPoint(
        { x: 100, y: 50 },
        projection({ zoom: 2, panX: 10, panY: -5 })
      )
    ).toEqual({ x: 20, y: 40 });
  });

  it('maps the origin of a negative viewBox to the container corner', () => {
    expect(
      projectLayoutPoint(
        { x: -100, y: -50 },
        projection({
          viewBox: '-100 -50 400 300',
          size: { width: 400, height: 300 }
        })
      )
    ).toEqual({ x: 0, y: 0 });
  });
});

describe('projectLayoutBox', () => {
  it('matches the projection of its corners', () => {
    const layout = projection({ zoom: 1.5, panX: -20, panY: 12 });
    const box = { minX: 40, minY: 60, maxX: 160, maxY: 120 };

    const topLeft = projectLayoutPoint({ x: 40, y: 60 }, layout);
    const bottomRight = projectLayoutPoint({ x: 160, y: 120 }, layout);

    expect(projectLayoutBox(box, layout)).toEqual({
      minX: topLeft.x,
      minY: topLeft.y,
      maxX: bottomRight.x,
      maxY: bottomRight.y
    });
  });
});

describe('layoutMaxZoom', () => {
  it('allows zooming until a centimetre spans 20 pixels', () => {
    expect(layoutMaxZoom(0.5)).toBeCloseTo(40, 10);
  });

  it('never goes below the default maximum of 5', () => {
    expect(layoutMaxZoom(10)).toBe(5);
  });

  it.each([0, -1, Number.NaN, Number.POSITIVE_INFINITY])(
    'falls back to the default maximum for scale %s',
    (scale) => {
      expect(layoutMaxZoom(scale)).toBe(5);
    }
  );
});

interface Translation {
  readonly e: number;
  readonly f: number;
}

class TranslatingDOMPoint {
  readonly x: number;
  readonly y: number;

  constructor(x = 0, y = 0) {
    this.x = x;
    this.y = y;
  }

  matrixTransform({ e, f }: Translation): { x: number; y: number } {
    return { x: this.x + e, y: this.y + f };
  }
}

const SCREEN_MATRIX: Translation & { inverse: () => Translation } = {
  e: 100,
  f: 200,
  inverse: () => ({ e: -100, f: -200 })
};

function svgGroup(withScreenCTM: boolean): SVGGElement {
  const group = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  if (withScreenCTM) {
    Object.defineProperty(group, 'getScreenCTM', {
      value: () => SCREEN_MATRIX
    });
  }
  return group;
}

describe('clientPointToGlobal', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it.each([
    ['without a group', null, TranslatingDOMPoint],
    [
      'when the group has no screen matrix',
      svgGroup(false),
      TranslatingDOMPoint
    ],
    ['without DOMPoint support', svgGroup(true), undefined]
  ])('returns null %s', (_label, group, domPoint) => {
    vi.stubGlobal('DOMPoint', domPoint);

    expect(clientPointToGlobal(group, 10, 20)).toBeNull();
  });

  it('maps the client point through the inverse screen matrix', () => {
    vi.stubGlobal('DOMPoint', TranslatingDOMPoint);

    expect(clientPointToGlobal(svgGroup(true), 110, 220)).toEqual({
      x: 10,
      y: 20
    });
  });
});
