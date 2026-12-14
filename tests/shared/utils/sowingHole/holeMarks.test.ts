import { describe, expect, it } from 'vitest';

import { groupHoleMarks } from '../../../../src/shared/utils/sowingHole/holeMarks';
import { buildCropPlacementItem } from '../../../fixtures/plantInstances/buildPlantInstance';

const BED_ID = '00000000-0000-4000-8000-000000000001';
const HOLE_ID = '00000000-0000-4000-8000-000000000002';

describe('groupHoleMarks', () => {
  it('puts crops without holeId in loose', () => {
    const looseCrop = buildCropPlacementItem({
      id: 'loose-1',
      bedId: BED_ID,
      holeId: undefined
    });

    const result = groupHoleMarks([looseCrop]);

    expect(result.loose).toHaveLength(1);
    expect(result.loose[0].id).toBe('loose-1');
    expect(result.marks).toEqual([]);
  });

  it('chains seeds with the same holeId within 1 cm into a single mark with centroid', () => {
    const crops = [
      buildCropPlacementItem({
        id: 'c1',
        bedId: BED_ID,
        holeId: HOLE_ID,
        position: { x: 10.0, y: 10.0 }
      }),
      buildCropPlacementItem({
        id: 'c2',
        bedId: BED_ID,
        holeId: HOLE_ID,
        position: { x: 10.4, y: 10.0 }
      }),
      buildCropPlacementItem({
        id: 'c3',
        bedId: BED_ID,
        holeId: HOLE_ID,
        position: { x: 10.8, y: 10.0 }
      })
    ];

    const result = groupHoleMarks(crops);

    expect(result.loose).toEqual([]);
    expect(result.marks).toHaveLength(1);
    expect(result.marks[0].count).toBe(3);
    expect(result.marks[0].holeId).toBe(HOLE_ID);
    expect(result.marks[0].position.x).toBeCloseTo(10.4, 5);
    expect(result.marks[0].position.y).toBeCloseTo(10.0, 5);
  });

  it('separates a seed farther than 1 cm into its own mark', () => {
    const crops = [
      buildCropPlacementItem({
        id: 'c1',
        bedId: BED_ID,
        holeId: HOLE_ID,
        position: { x: 10.0, y: 10.0 }
      }),
      buildCropPlacementItem({
        id: 'c2',
        bedId: BED_ID,
        holeId: HOLE_ID,
        position: { x: 10.2, y: 10.0 }
      }),
      buildCropPlacementItem({
        id: 'c3',
        bedId: BED_ID,
        holeId: HOLE_ID,
        position: { x: 20.0, y: 10.0 }
      })
    ];

    const result = groupHoleMarks(crops);

    expect(result.loose).toEqual([]);
    expect(result.marks).toHaveLength(2);
    const counts = result.marks.map((m) => m.count).sort((a, b) => a - b);
    expect(counts).toEqual([1, 2]);
  });
});
