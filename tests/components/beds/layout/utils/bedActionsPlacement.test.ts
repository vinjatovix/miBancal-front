import { describe, expect, it } from 'vitest';

import {
  placeBedActionsMenu,
  placeBedActionsTrigger
} from '../../../../../src/components/beds/layout/utils/bedActionsPlacement';

const CANVAS = { width: 800, height: 600 };

describe('placeBedActionsTrigger', () => {
  it('places the trigger 8 px to the right of the top right corner of the bed', () => {
    expect(
      placeBedActionsTrigger(
        { minX: 100, minY: 50, maxX: 300, maxY: 200 },
        CANVAS
      )
    ).toEqual({ x: 308, y: 50 });
  });

  it('keeps the trigger in the top right corner of a canvas filled by the bed', () => {
    expect(
      placeBedActionsTrigger({ minX: 0, minY: 0, maxX: 800, maxY: 600 }, CANVAS)
    ).toEqual({ x: 760, y: 8 });
  });

  it.each([
    { minX: -900, minY: -700, maxX: -700, maxY: -650 },
    { minX: 1200, minY: 900, maxX: 1400, maxY: 1000 }
  ])('keeps the trigger inside the canvas for a bed out of view', (box) => {
    const { x, y } = placeBedActionsTrigger(box, CANVAS);

    expect(x).toBeGreaterThanOrEqual(8);
    expect(x).toBeLessThanOrEqual(800 - 8 - 32);
    expect(y).toBeGreaterThanOrEqual(8);
    expect(y).toBeLessThanOrEqual(600 - 8 - 32);
  });
});

describe('placeBedActionsMenu', () => {
  const MENU = { width: 200, height: 150 };

  it('opens the list below the trigger aligned to its right edge', () => {
    expect(placeBedActionsMenu({ x: 500, y: 100 }, MENU, CANVAS)).toEqual({
      x: 332,
      y: 136,
      maxHeight: 584
    });
  });

  it('opens the list above the trigger when it does not fit below', () => {
    expect(placeBedActionsMenu({ x: 500, y: 500 }, MENU, CANVAS)).toEqual({
      x: 332,
      y: 346,
      maxHeight: 584
    });
  });

  it('limits a list taller than the canvas to the canvas height minus 16 px', () => {
    expect(
      placeBedActionsMenu(
        { x: 500, y: 100 },
        { width: 200, height: 700 },
        CANVAS
      )
    ).toEqual({ x: 332, y: 8, maxHeight: 584 });
  });

  it('keeps the list inside the canvas next to its left edge', () => {
    expect(placeBedActionsMenu({ x: 8, y: 100 }, MENU, CANVAS).x).toBe(8);
  });
});
