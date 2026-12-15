import { describe, expect, it } from 'vitest';

import { clusterBedHoles } from '../../../../src/shared/utils/sowingHole/holeClusters';
import { buildCropPlacementItem } from '../../../fixtures/plantInstances/buildPlantInstance';

const BED_ID = '00000000-0000-4000-8000-000000000001';
const HOLE_ID = '00000000-0000-4000-8000-000000000002';
const OTHER_HOLE_ID = '00000000-0000-4000-8000-000000000003';

describe('clusterBedHoles', () => {
  it('does not form clusters from crops without holeId', () => {
    const crop = buildCropPlacementItem({
      bedId: BED_ID,
      holeId: undefined
    });

    const clusters = clusterBedHoles([crop]);

    expect(clusters).toEqual([]);
  });

  it('groups 3 crops with same holeId within 0.5 cm of each other into 1 cluster', () => {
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
        position: { x: 10.3, y: 10.0 }
      }),
      buildCropPlacementItem({
        id: 'c3',
        bedId: BED_ID,
        holeId: HOLE_ID,
        position: { x: 10.1, y: 10.4 }
      })
    ];

    const clusters = clusterBedHoles(crops);

    expect(clusters).toHaveLength(1);
    expect(clusters[0].count).toBe(3);
    expect(clusters[0].holeId).toBe(HOLE_ID);
    expect(clusters[0].cropIds).toEqual(['c1', 'c2', 'c3']);
  });

  it('splits crops with the same holeId into 2 clusters when one is 2 cm away', () => {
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
        position: { x: 12.0, y: 10.0 }
      })
    ];

    const clusters = clusterBedHoles(crops);

    expect(clusters).toHaveLength(2);
    const counts = clusters.map((c) => c.count).sort((a, b) => a - b);
    expect(counts).toEqual([1, 2]);
  });

  it('computes centroid as the exact average of x and y coordinates', () => {
    const crops = [
      buildCropPlacementItem({
        id: 'c1',
        bedId: BED_ID,
        holeId: HOLE_ID,
        position: { x: 10.0, y: 20.0 }
      }),
      buildCropPlacementItem({
        id: 'c2',
        bedId: BED_ID,
        holeId: HOLE_ID,
        position: { x: 10.4, y: 20.6 }
      })
    ];

    const clusters = clusterBedHoles(crops);

    expect(clusters).toHaveLength(1);
    expect(clusters[0].centroid.x).toBeCloseTo(10.2, 5);
    expect(clusters[0].centroid.y).toBeCloseTo(20.3, 5);
    expect(clusters[0].count).toBe(2);
  });

  it('never merges crops with different holeIds', () => {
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
        holeId: OTHER_HOLE_ID,
        position: { x: 10.1, y: 10.1 }
      })
    ];

    const clusters = clusterBedHoles(crops);

    expect(clusters).toHaveLength(2);
    expect(clusters.map((c) => c.holeId)).toContain(HOLE_ID);
    expect(clusters.map((c) => c.holeId)).toContain(OTHER_HOLE_ID);
  });
});
