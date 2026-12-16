import { describe, expect, it } from 'vitest';

import type { ResolvedGreenhouse } from '../../../../src/components/beds/layout/utils/layoutTypes';
import {
  spiralCandidates,
  spiralStep
} from '../../../../src/shared/utils/bedDuplication/spiralCandidates';
import {
  findGreenhousePlacement,
  MAX_GREENHOUSE_RINGS,
  searchRings
} from '../../../../src/shared/utils/greenhouse/findGreenhousePlacement';
import type { LayoutBed } from '../../../../src/shared/utils/greenhouse/layoutRules';
import { buildRectangleShape } from '../../../fixtures/beds/buildBedShape';

const VIEW = '0 0 1000 1000';

function bed(x: number, y: number, width = 100, height = 100): LayoutBed {
  return {
    id: `bed-${x}-${y}`,
    shape: buildRectangleShape(),
    width,
    height,
    position: { x, y },
    rotation: 0
  };
}

function greenhouse(
  x: number,
  y: number,
  width = 600,
  height = 300
): ResolvedGreenhouse {
  return {
    id: `gh-${x}`,
    name: 'Otro',
    width,
    height,
    position: { x, y },
    rotation: 0
  };
}

describe('findGreenhousePlacement', () => {
  it('centres the greenhouse on the visible area when it is free', () => {
    expect(
      findGreenhousePlacement({
        width: 600,
        height: 300,
        visibleViewBox: VIEW,
        beds: [],
        greenhouses: []
      })
    ).toEqual({ x: 200, y: 350 });
  });

  it('centres the turned outline and checks it against the beds', () => {
    const position = findGreenhousePlacement({
      width: 600,
      height: 300,
      rotation: 90,
      visibleViewBox: VIEW,
      beds: [bed(100, 450)],
      greenhouses: []
    });

    expect(position?.x).toBeCloseTo(650, 6);
    expect(position?.y).toBeCloseTo(200, 6);
  });

  it('takes the first free spiral candidate when a bed sits in the centre', () => {
    const blocker = bed(450, 450);
    const position = findGreenhousePlacement({
      width: 600,
      height: 300,
      visibleViewBox: VIEW,
      beds: [blocker],
      greenhouses: []
    });

    const [first] = spiralCandidates(spiralStep(600, 300), 1);
    expect(position).toEqual({
      x: 200 + (first?.dx ?? 0),
      y: 350 + (first?.dy ?? 0)
    });
  });

  it('skips a candidate that overlaps a greenhouse but accepts one that touches it', () => {
    const position = findGreenhousePlacement({
      width: 600,
      height: 300,
      visibleViewBox: VIEW,
      beds: [],
      greenhouses: [greenhouse(200, 50)]
    });

    expect(position).toEqual({ x: 200, y: 350 });
    expect(
      findGreenhousePlacement({
        width: 600,
        height: 300,
        visibleViewBox: VIEW,
        beds: [],
        greenhouses: [greenhouse(200, 60)]
      })
    ).not.toEqual({ x: 200, y: 350 });
  });

  it('keeps one centimetre of clearance from every bed', () => {
    const touching = bed(800, 350);
    const position = findGreenhousePlacement({
      width: 600,
      height: 300,
      visibleViewBox: VIEW,
      beds: [touching],
      greenhouses: []
    });

    expect(position).not.toEqual({ x: 200, y: 350 });
  });

  it('returns null when every ring is taken', () => {
    expect(
      findGreenhousePlacement({
        width: 600,
        height: 300,
        visibleViewBox: VIEW,
        beds: [],
        greenhouses: [greenhouse(-1_000_000, -1_000_000, 2_000_000, 2_000_000)]
      })
    ).toBeNull();
  });
});

describe('searchRings', () => {
  it('never goes past 64 rings', () => {
    expect(MAX_GREENHOUSE_RINGS).toBe(64);
    expect(
      searchRings(
        { minX: 0, minY: 0, maxX: 600, maxY: 300 },
        {
          minX: -1_000_000,
          minY: -1_000_000,
          maxX: 1_000_000,
          maxY: 1_000_000
        },
        601
      )
    ).toBe(64);
  });

  it('covers the union of the placed items plus two rings', () => {
    expect(
      searchRings(
        { minX: 0, minY: 0, maxX: 600, maxY: 300 },
        { minX: -1202, minY: 0, maxX: 600, maxY: 300 },
        601
      )
    ).toBe(4);
  });
});
