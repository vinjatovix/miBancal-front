import { describe, expect, it, vi } from 'vitest';

import type { ResolvedGreenhouse } from '../../../../src/components/beds/layout/utils/layoutTypes';
import type { BedPlacement } from '../../../../src/shared/utils/bedShape/bedShapeTypes';
import { footprintsOverlap } from '../../../../src/shared/utils/bedShape/footprintOverlap';
import {
  containingGreenhouse,
  findLayoutViolations
} from '../../../../src/shared/utils/greenhouse/layoutRules';
import {
  buildCircleShape,
  buildRectangleShape,
  buildUnknownShape
} from '../../../fixtures/beds/buildBedShape';

vi.mock(
  '../../../../src/shared/utils/bedShape/footprintOverlap',
  async (importOriginal) => {
    const original =
      await importOriginal<
        typeof import('../../../../src/shared/utils/bedShape/footprintOverlap')
      >();
    return {
      ...original,
      footprintsOverlap: vi.fn(original.footprintsOverlap)
    };
  }
);

type LayoutBed = BedPlacement & { readonly id: string };

function bed(
  id: string,
  x: number,
  y: number,
  width = 100,
  height = 100,
  shape = buildRectangleShape()
): LayoutBed {
  return { id, shape, width, height, position: { x, y }, rotation: 0 };
}

function greenhouse(
  id: string,
  x: number,
  y: number,
  width = 600,
  height = 300,
  rotation = 0
): ResolvedGreenhouse {
  return { id, name: id, width, height, position: { x, y }, rotation };
}

describe('findLayoutViolations', () => {
  it('reports two greenhouses that overlap', () => {
    const greenhouses = [greenhouse('a', 0, 0), greenhouse('b', 500, 0)];

    expect(findLayoutViolations({ beds: [], greenhouses })).toEqual({
      greenhouseOverlaps: [['a', 'b']],
      wallCrossings: []
    });
  });

  it('accepts two greenhouses that only touch', () => {
    const greenhouses = [greenhouse('a', 0, 0), greenhouse('b', 600, 0)];

    expect(
      findLayoutViolations({ beds: [], greenhouses }).greenhouseOverlaps
    ).toEqual([]);
  });

  it('reports a bed that crosses a wall', () => {
    const result = findLayoutViolations({
      beds: [bed('b1', 550, 100)],
      greenhouses: [greenhouse('g1', 0, 0)]
    });

    expect(result.wallCrossings).toEqual([{ bedId: 'b1', greenhouseId: 'g1' }]);
  });

  it('accepts a bed wholly inside and a bed wholly outside touching the wall', () => {
    const result = findLayoutViolations({
      beds: [bed('inside', 0, 0), bed('outside', 600, 0)],
      greenhouses: [greenhouse('g1', 0, 0)]
    });

    expect(result.wallCrossings).toEqual([]);
  });

  it('checks a round bed against the real outline of a rotated wall', () => {
    const round = bed('round', 90, 0, 40, 40, buildCircleShape());
    const rotated = greenhouse('g1', 0, 0, 200, 200, 45);

    expect(
      findLayoutViolations({ beds: [round], greenhouses: [rotated] })
        .wallCrossings
    ).toEqual([]);
  });

  it('treats a bed of unknown shape as a rectangle', () => {
    const unknown = bed('odd', 550, 100, 100, 100, buildUnknownShape());

    expect(
      findLayoutViolations({
        beds: [unknown],
        greenhouses: [greenhouse('g1', 0, 0)]
      }).wallCrossings
    ).toEqual([{ bedId: 'odd', greenhouseId: 'g1' }]);
  });

  it('only runs the geometry on pairs whose boxes intersect', () => {
    const greenhouses = Array.from({ length: 10 }, (_, index) =>
      greenhouse(`g${index}`, index * 700, 0)
    );
    const inside = Array.from({ length: 20 }, (_, index) =>
      bed(`in${index}`, Math.floor(index / 2) * 700 + (index % 2) * 300, 50)
    );
    const far = Array.from({ length: 180 }, (_, index) =>
      bed(`far${index}`, index * 120, 5000)
    );
    vi.mocked(footprintsOverlap).mockClear();

    const result = findLayoutViolations({
      beds: [...inside, ...far],
      greenhouses
    });

    expect(result).toEqual({ greenhouseOverlaps: [], wallCrossings: [] });
    expect(vi.mocked(footprintsOverlap)).toHaveBeenCalledTimes(20);
  });
});

describe('containingGreenhouse', () => {
  const greenhouses = [greenhouse('g1', 0, 0), greenhouse('g2', 1000, 0)];

  it('returns the greenhouse that holds the whole bed', () => {
    expect(containingGreenhouse(bed('b1', 1100, 50), greenhouses)?.id).toBe(
      'g2'
    );
  });

  it('returns null for a bed outside or across a wall', () => {
    expect(containingGreenhouse(bed('b1', 700, 50), greenhouses)).toBeNull();
    expect(containingGreenhouse(bed('b2', 550, 50), greenhouses)).toBeNull();
  });
});
