import { describe, expect, it } from 'vitest';

import { rotatedRectVertices } from '../../../../../src/components/beds/layout/utils/layoutGeometry';
import {
  findBedAtPoint,
  globalToBedLocal,
  isLocalPointInsideBed,
  localPointInBed
} from '../../../../../src/components/beds/layout/utils/plantPlacementGeometry';
import type { ResolvedBed } from '../../../../../src/components/beds/layout/utils/layoutTypes';
import {
  buildCircleShape,
  buildUnknownShape
} from '../../../../fixtures/beds/buildBedShape';

function buildBed(overrides: Partial<ResolvedBed> = {}): ResolvedBed {
  return {
    id: 'bed-1',
    name: 'B1',
    width: 90,
    height: 600,
    shape: { kind: 'rectangle' },
    position: { x: 100, y: 50 },
    rotation: 0,
    ...overrides
  };
}

describe('globalToBedLocal', () => {
  it.each([0, 30, 90, 180, 270])(
    'maps each rotated rect vertex back to its local corner (rotation %i)',
    (rotation) => {
      const bed = buildBed({ rotation });
      const vertices = rotatedRectVertices(bed);
      const corners = [
        { x: 0, y: 0 },
        { x: bed.width, y: 0 },
        { x: bed.width, y: bed.height },
        { x: 0, y: bed.height }
      ];
      vertices.forEach((vertex, index) => {
        const local = globalToBedLocal(bed, vertex);
        expect(local.x).toBeCloseTo(corners[index].x, 6);
        expect(local.y).toBeCloseTo(corners[index].y, 6);
      });
    }
  );
});

describe('isLocalPointInsideBed', () => {
  it('accepts points within the bed and rejects points outside', () => {
    const bed = buildBed();
    expect(isLocalPointInsideBed(bed, { x: 45, y: 300 })).toBe(true);
    expect(isLocalPointInsideBed(bed, { x: 0, y: 0 })).toBe(true);
    expect(isLocalPointInsideBed(bed, { x: 91, y: 300 })).toBe(false);
    expect(isLocalPointInsideBed(bed, { x: 45, y: 601 })).toBe(false);
    expect(isLocalPointInsideBed(bed, { x: -1, y: 10 })).toBe(false);
  });
});

describe('findBedAtPoint', () => {
  it('returns the bed whose rotated footprint contains the point', () => {
    const horizontal = buildBed({
      id: 'horizontal',
      rotation: 90,
      position: { x: 0, y: 0 }
    });
    const center = globalToBedLocalCenter(horizontal);
    expect(findBedAtPoint([horizontal], center)?.id).toBe('horizontal');
  });

  it('returns null when the point is on no bed', () => {
    const bed = buildBed({ position: { x: 0, y: 0 }, rotation: 0 });
    expect(findBedAtPoint([bed], { x: -500, y: -500 })).toBeNull();
  });
});

function globalToBedLocalCenter(bed: ResolvedBed): { x: number; y: number } {
  const vertices = rotatedRectVertices(bed);
  const sum = vertices.reduce(
    (acc, vertex) => ({ x: acc.x + vertex.x, y: acc.y + vertex.y }),
    { x: 0, y: 0 }
  );
  return { x: sum.x / vertices.length, y: sum.y / vertices.length };
}

describe('shape-aware hit testing', () => {
  const round = buildBed({
    shape: buildCircleShape(),
    width: 60,
    height: 60,
    position: { x: 100, y: 100 },
    rotation: 0
  });

  it('does not treat a corner of the square as inside a round bed', () => {
    expect(isLocalPointInsideBed(round, { x: 2, y: 2 })).toBe(false);
    expect(findBedAtPoint([round], { x: 102, y: 102 })).toBeNull();
  });

  it('finds a round bed from a point inside its circle', () => {
    expect(findBedAtPoint([round], { x: 130, y: 130 })).toBe(round);
  });

  it('maps global points of a round bed without its stored rotation', () => {
    const rotatedRound = { ...round, rotation: 90 };

    expect(globalToBedLocal(rotatedRound, { x: 110, y: 120 })).toEqual({
      x: 10,
      y: 20
    });
  });

  it('treats an unknown shape as its rectangle', () => {
    const unknown = buildBed({
      shape: buildUnknownShape(),
      width: 60,
      height: 60,
      position: { x: 0, y: 0 }
    });

    expect(isLocalPointInsideBed(unknown, { x: 2, y: 2 })).toBe(true);
    expect(findBedAtPoint([unknown], { x: 2, y: 2 })).toBe(unknown);
  });
});

describe('localPointInBed', () => {
  const bed = buildBed({ rotation: 90 });
  const other = buildBed({ id: 'bed-2', position: { x: 900, y: 50 } });

  it('returns the local point inside the given bed', () => {
    const local = localPointInBed([bed, other], bed.id, { x: 80, y: 60 });

    expect(local?.x).toBeCloseTo(10);
    expect(local?.y).toBeCloseTo(20);
  });

  it.each([
    ['outside every bed', bed.id, { x: 0, y: 0 }],
    ['in another bed', bed.id, { x: 910, y: 60 }],
    ['without a bed', null, { x: 80, y: 60 }]
  ])('returns null for a point %s', (_place, bedId, global) => {
    expect(localPointInBed([bed, other], bedId, global)).toBeNull();
  });
});
