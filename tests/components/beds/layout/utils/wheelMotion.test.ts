import { describe, expect, it } from 'vitest';

import {
  WHEEL_MOTIONS,
  wheelMotion,
  type WheelInput
} from '../../../../../src/components/beds/layout/utils/wheelMotion';

const PAGE_HEIGHT_PX = 600;

function wheel(overrides: Partial<WheelInput>): WheelInput {
  return {
    deltaX: 0,
    deltaY: 0,
    deltaMode: WheelEvent.DOM_DELTA_PIXEL,
    shiftKey: false,
    ctrlKey: false,
    metaKey: false,
    ...overrides
  };
}

describe('wheelMotion', () => {
  it.each([
    ['pixels in both directions', { deltaX: 12, deltaY: 30 }, -12, -30],
    ['lines', { deltaY: 3, deltaMode: WheelEvent.DOM_DELTA_LINE }, 0, -120],
    ['pages', { deltaY: 1, deltaMode: WheelEvent.DOM_DELTA_PAGE }, 0, -600],
    ['Shift and a vertical turn', { shiftKey: true, deltaY: 100 }, -100, 0],
    [
      'Shift when the browser already swapped the axes',
      { shiftKey: true, deltaX: 100 },
      -100,
      0
    ],
    [
      'Shift and a turn the other way',
      { shiftKey: true, deltaX: 5, deltaY: -100 },
      100,
      0
    ]
  ])('pans with %s', (_case, input, dx, dy) => {
    expect(wheelMotion(wheel(input), PAGE_HEIGHT_PX)).toEqual({
      kind: WHEEL_MOTIONS.pan,
      dx,
      dy
    });
  });

  it.each([
    ['a pinch that opens', { ctrlKey: true, deltaY: -10 }, 1.1052],
    ['a pinch that closes', { ctrlKey: true, deltaY: 10 }, 0.9048],
    ['Ctrl and a wheel step forwards', { ctrlKey: true, deltaY: -100 }, 1.25],
    ['Ctrl and a wheel step backwards', { ctrlKey: true, deltaY: 100 }, 0.8],
    ['Command and a long slide', { metaKey: true, deltaY: -100 }, 1.2214],
    ['Command and a short slide', { metaKey: true, deltaY: -10 }, 1.0202]
  ])('zooms with %s', (_case, input, factor) => {
    expect(wheelMotion(wheel(input), PAGE_HEIGHT_PX)).toEqual({
      kind: WHEEL_MOTIONS.zoom,
      factor: expect.closeTo(factor, 4)
    });
  });
});
