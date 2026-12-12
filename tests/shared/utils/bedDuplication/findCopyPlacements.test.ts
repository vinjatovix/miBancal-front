import { describe, expect, it } from 'vitest';

import { findCopyPlacements } from '../../../../src/shared/utils/bedDuplication/findCopyPlacements';
import { bodyOf } from '../../../../src/shared/utils/bedDuplication/placementProbe';
import { footprintsOverlap } from '../../../../src/shared/utils/bedShape/footprintOverlap';
import type { BedPlacement } from '../../../../src/shared/utils/bedShape/bedShapeTypes';
import {
  buildCircularObstacle,
  buildDuplicationSource,
  buildPlacedObstacle,
  buildUnknownShapeObstacle
} from '../../../fixtures/beds/bedDuplication';
import { buildCircleShape } from '../../../fixtures/beds/buildBedShape';

const FRAME = { width: 1500, height: 1000 };
const NO_FRAME = { width: null, height: null };

function placementOf(
  source: BedPlacement,
  copy: { position: { x: number; y: number }; rotation: number }
): BedPlacement {
  return { ...source, position: copy.position, rotation: copy.rotation };
}

function gapBetween(a: BedPlacement, b: BedPlacement): number {
  const inflated = { ...a, width: a.width + 1.5, height: a.height + 1.5 };
  const centered = {
    ...inflated,
    position: { x: a.position.x - 0.75, y: a.position.y - 0.75 }
  };
  return footprintsOverlap(bodyOf(centered).footprint, bodyOf(b).footprint)
    ? 0
    : 1;
}

function expectNoContacts(placements: readonly BedPlacement[]) {
  placements.forEach((first, index) => {
    placements.slice(index + 1).forEach((second) => {
      expect(gapBetween(first, second)).toBe(1);
    });
  });
}

describe('findCopyPlacements', () => {
  it('places three copies without overlaps or contact', () => {
    const source = buildDuplicationSource();

    const result = findCopyPlacements({
      source,
      copies: 3,
      obstacles: [source],
      frame: FRAME
    });

    expect(result).toHaveLength(3);
    expect(result.every((copy) => copy.insideFrame)).toBe(true);
    expectNoContacts([
      source,
      ...result.map((copy) => placementOf(source, copy))
    ]);
  });

  it('puts the first copy in the closest gap around the original', () => {
    const source = buildDuplicationSource();

    const [first] = findCopyPlacements({
      source,
      copies: 1,
      obstacles: [source],
      frame: FRAME
    });

    const distance = Math.hypot(
      first.position.x - source.position.x,
      first.position.y - source.position.y
    );
    expect(distance).toBeLessThanOrEqual(101 * Math.SQRT2 + 0.001);
  });

  it('keeps the rotation of the original', () => {
    const source = buildDuplicationSource({ rotation: 90 });

    const result = findCopyPlacements({
      source,
      copies: 2,
      obstacles: [source],
      frame: FRAME
    });

    expect(result.map((copy) => copy.rotation)).toEqual([90, 90]);
  });

  it('checks round beds with their circular outline', () => {
    const source = buildDuplicationSource({ shape: buildCircleShape() });

    const result = findCopyPlacements({
      source,
      copies: 4,
      obstacles: [source],
      frame: FRAME
    });

    expectNoContacts([
      source,
      ...result.map((copy) => placementOf(source, copy))
    ]);
  });

  it('checks rotated beds with their rotated outline', () => {
    const source = buildDuplicationSource({
      width: 200,
      height: 50,
      rotation: 45
    });

    const result = findCopyPlacements({
      source,
      copies: 3,
      obstacles: [source],
      frame: FRAME
    });

    expectNoContacts([
      source,
      ...result.map((copy) => placementOf(source, copy))
    ]);
  });

  it('treats unknown shapes as their bounding rectangle', () => {
    const source = buildDuplicationSource({ position: { x: 100, y: 100 } });
    const blocker = buildUnknownShapeObstacle({
      id: 'unknown',
      position: { x: 201, y: 100 }
    });

    const [copy] = findCopyPlacements({
      source,
      copies: 1,
      obstacles: [source, blocker],
      frame: FRAME
    });

    expect(
      footprintsOverlap(
        bodyOf(placementOf(source, copy)).footprint,
        bodyOf(blocker).footprint
      )
    ).toBe(false);
  });

  it('avoids circular obstacles', () => {
    const source = buildDuplicationSource({ position: { x: 100, y: 100 } });
    const round = buildCircularObstacle({
      id: 'round',
      position: { x: 201, y: 100 }
    });

    const [copy] = findCopyPlacements({
      source,
      copies: 1,
      obstacles: [source, round],
      frame: FRAME
    });

    expect(
      footprintsOverlap(
        bodyOf(placementOf(source, copy)).footprint,
        bodyOf(round).footprint
      )
    ).toBe(false);
  });

  it('turns every placed copy into an obstacle for the next one', () => {
    const source = buildDuplicationSource();

    const result = findCopyPlacements({
      source,
      copies: 8,
      obstacles: [source],
      frame: FRAME
    });

    const keys = result.map((copy) => `${copy.position.x},${copy.position.y}`);
    expect(new Set(keys).size).toBe(8);
  });

  it('counts every copy as inside when the location has no frame', () => {
    const source = buildDuplicationSource();

    const result = findCopyPlacements({
      source,
      copies: 5,
      obstacles: [source],
      frame: NO_FRAME
    });

    expect(result.every((copy) => copy.insideFrame)).toBe(true);
  });

  it('sends copies outside the frame when the gaps run out', () => {
    const source = buildDuplicationSource({ position: { x: 0, y: 0 } });
    const crowded = [
      source,
      buildPlacedObstacle({ id: 'a', position: { x: 102, y: 0 } }),
      buildPlacedObstacle({ id: 'b', position: { x: 0, y: 102 } }),
      buildPlacedObstacle({ id: 'c', position: { x: 102, y: 102 } })
    ];

    const result = findCopyPlacements({
      source,
      copies: 10,
      obstacles: crowded,
      frame: { width: 204, height: 204 }
    });

    expect(result.filter((copy) => !copy.insideFrame)).toHaveLength(10);
    expectNoContacts([
      ...crowded,
      ...result.map((copy) => placementOf(source, copy))
    ]);
  });

  it('fills the inside gaps first and only then goes outside', () => {
    const source = buildDuplicationSource({ position: { x: 0, y: 0 } });

    const result = findCopyPlacements({
      source,
      copies: 10,
      obstacles: [source],
      frame: { width: 204, height: 204 }
    });

    const inside = result.filter((copy) => copy.insideFrame);
    expect(inside).toHaveLength(3);
    expect(result.filter((copy) => !copy.insideFrame)).toHaveLength(7);
    expectNoContacts([
      source,
      ...result.map((copy) => placementOf(source, copy))
    ]);
  });

  it('finishes 20 copies among 200 beds in under 100 ms', () => {
    const source = buildDuplicationSource({ position: { x: 700, y: 450 } });
    const obstacles = Array.from({ length: 200 }, (_, index) =>
      buildPlacedObstacle({
        id: `bed-${index}`,
        position: { x: (index % 20) * 102, y: Math.floor(index / 20) * 102 }
      })
    );
    const run = () => {
      const started = performance.now();
      const placements = findCopyPlacements({
        source,
        copies: 20,
        obstacles: [source, ...obstacles],
        frame: { width: 2040, height: 1020 }
      });
      return { placements, elapsed: performance.now() - started };
    };

    const runs = [run(), run(), run()];

    expect(runs[0]!.placements).toHaveLength(20);
    expect(Math.min(...runs.map((entry) => entry.elapsed))).toBeLessThan(100);
  });
});

describe('findCopyPlacements with the original outside the frame', () => {
  it('places the copy right next to the original', () => {
    const source = buildDuplicationSource({
      width: 100,
      height: 100,
      position: { x: 1600, y: 500 }
    });
    const [copy] = findCopyPlacements({
      source,
      copies: 1,
      obstacles: [source],
      frame: { width: 1500, height: 1000 }
    });
    expect(Math.abs(copy.position.x - source.position.x)).toBeLessThanOrEqual(
      101
    );
    expect(Math.abs(copy.position.y - source.position.y)).toBeLessThanOrEqual(
      101
    );
  });
});

describe('findCopyPlacements when the location omits its size', () => {
  it('places the copies around the original instead of below everything', () => {
    const source = buildDuplicationSource({
      shape: buildCircleShape(),
      width: 26,
      height: 26,
      position: { x: 570, y: 420 }
    });
    const obstacles = [
      source,
      buildPlacedObstacle({
        width: 600,
        height: 90,
        position: { x: 180, y: 60 }
      }),
      buildPlacedObstacle({
        width: 600,
        height: 120,
        position: { x: 180, y: 210 }
      })
    ];

    const placements = findCopyPlacements({
      source,
      copies: 3,
      obstacles,
      frame: {}
    });

    placements.forEach((copy) => {
      expect(
        Math.hypot(
          copy.position.x - source.position.x,
          copy.position.y - source.position.y
        )
      ).toBeLessThanOrEqual(27 * Math.SQRT2);
      expect(copy.insideFrame).toBe(true);
    });
  });
});
