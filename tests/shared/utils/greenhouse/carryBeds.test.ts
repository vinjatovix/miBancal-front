import { describe, expect, it } from 'vitest';

import type { ResolvedGreenhouse } from '../../../../src/components/beds/layout/utils/layoutTypes';
import {
  capturedBeds,
  rotateCarried,
  translateCarried
} from '../../../../src/shared/utils/greenhouse/carryBeds';
import type { LayoutBed } from '../../../../src/shared/utils/greenhouse/layoutRules';
import {
  buildCircleShape,
  buildRectangleShape
} from '../../../fixtures/beds/buildBedShape';

const GREENHOUSE: ResolvedGreenhouse = {
  id: 'gh',
  name: 'Norte',
  width: 600,
  height: 300,
  position: { x: 0, y: 0 },
  rotation: 0
};

function bed(
  id: string,
  x: number,
  y: number,
  overrides: Partial<LayoutBed> = {}
): LayoutBed {
  return {
    id,
    shape: buildRectangleShape(),
    width: 100,
    height: 50,
    position: { x, y },
    rotation: 0,
    ...overrides
  };
}

describe('capturedBeds', () => {
  it('captures beds wholly inside, including one touching the wall from inside', () => {
    const inside = bed('inside', 100, 100);
    const touching = bed('touching', 0, 0);
    const crossing = bed('crossing', 550, 100);
    const outside = bed('outside', 700, 100);

    expect(
      capturedBeds(GREENHOUSE, [inside, touching, crossing, outside]).map(
        (item) => item.id
      )
    ).toEqual(['inside', 'touching']);
  });
});

describe('translateCarried', () => {
  it('moves every bed by the same distance', () => {
    expect(translateCarried([bed('a', 10, 20)], 30, -5)).toEqual([
      bed('a', 40, 15)
    ]);
  });

  it('keeps the relative position of ten beds to the greenhouse', () => {
    const beds = Array.from({ length: 10 }, (_, index) =>
      bed(`b${index}`, 10 + index * 50, 20 + index * 20)
    );

    const moved = translateCarried(beds, 137, -42);

    moved.forEach((item, index) => {
      const original = beds[index];
      expect(item.position.x - 137).toBe(original?.position.x);
      expect(item.position.y + 42).toBe(original?.position.y);
    });
  });
});

describe('rotateCarried', () => {
  it('turns a rectangle around the pivot and adds the angle to its rotation', () => {
    const [rotated] = rotateCarried(
      [bed('a', 100, 0, { rotation: 300 })],
      { x: 0, y: 0 },
      90
    );

    expect(rotated?.rotation).toBe(30);
    expect(rotated?.position.x).toBeCloseTo(0, 6);
    expect(rotated?.position.y).toBeCloseTo(100, 6);
  });

  it('wraps a rectangle rotation past 359 back to 0', () => {
    const [rotated] = rotateCarried(
      [bed('a', 100, 0, { rotation: 270 })],
      { x: 0, y: 0 },
      90
    );

    expect(rotated?.rotation).toBe(0);
  });

  it('keeps a circle at rotation 0 and moves it from its rotated centre', () => {
    const circle = bed('c', 100, 0, {
      shape: buildCircleShape(),
      width: 60,
      height: 60
    });

    const [rotated] = rotateCarried([circle], { x: 0, y: 0 }, 90);

    expect(rotated?.rotation).toBe(0);
    expect(rotated?.position.x).toBeCloseTo(-60, 6);
    expect(rotated?.position.y).toBeCloseTo(100, 6);
  });

  it('returns to the original positions after four quarter turns', () => {
    const beds = [
      bed('a', 37.5, 12.25, { rotation: 15 }),
      bed('c', 210, 80, { shape: buildCircleShape(), width: 60, height: 60 })
    ];
    const pivot = { x: 13, y: 7 };

    let current: readonly LayoutBed[] = beds;
    for (let turn = 0; turn < 4; turn += 1) {
      current = rotateCarried(current, pivot, 90);
    }

    expect(current).toEqual(beds);
  });
});

describe('rotating one degree at a time', () => {
  const START: ResolvedGreenhouse = {
    ...GREENHOUSE,
    position: { x: 90, y: 150 }
  };
  const BEDS: readonly LayoutBed[] = [
    bed('right', 590, 380),
    bed('bottom', 369, 390, { width: 120, height: 60 }),
    bed('corner', 90, 150, { width: 120, height: 60 }),
    bed('round', 90, 370, { shape: buildCircleShape(), width: 80, height: 80 })
  ];

  function turn(
    state: { greenhouse: ResolvedGreenhouse; beds: readonly LayoutBed[] },
    delta: number
  ) {
    const carried = capturedBeds(state.greenhouse, state.beds);
    expect(carried.map((item) => item.id)).toEqual(
      state.beds.map((item) => item.id)
    );
    return {
      greenhouse: {
        ...state.greenhouse,
        rotation: state.greenhouse.rotation + delta
      },
      beds: rotateCarried(carried, state.greenhouse.position, delta)
    };
  }

  it('keeps every bed touching the walls inside for a full turn and back', () => {
    let state = { greenhouse: START, beds: BEDS };
    for (let step = 0; step < 360; step += 1) state = turn(state, 1);
    for (let step = 0; step < 360; step += 1) state = turn(state, -1);

    state.beds.forEach((item, index) => {
      const original = BEDS[index];
      expect(item.rotation).toBe(original?.rotation);
      expect(
        Math.abs(item.position.x - (original?.position.x ?? 0))
      ).toBeLessThanOrEqual(1e-6);
      expect(
        Math.abs(item.position.y - (original?.position.y ?? 0))
      ).toBeLessThanOrEqual(1e-6);
    });
  });
});
