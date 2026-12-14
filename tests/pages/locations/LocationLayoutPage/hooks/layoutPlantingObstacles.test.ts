import { describe, expect, it } from 'vitest';

import { evaluateStoredPlacement } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/layoutPlantingOperations';
import { computeDuplicatePlacements } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/layoutDuplicatePlacements';
import type { CropPlacementItem } from '../../../../../src/types/PlantInstance/plantPlacementTypes';
import { buildCropPlacementItem } from '../../../../fixtures/plantInstances/buildPlantInstance';

const BED = {
  id: 'bed-1',
  width: 1000,
  height: 1000,
  shape: { kind: 'rectangle' }
};
const GRID_SIZE = 32;
const GRID_STEP = 30;

function buildGrid(count: number): readonly CropPlacementItem[] {
  return Array.from({ length: count }, (_, index) =>
    buildCropPlacementItem({
      id: `crop-${index}`,
      position: {
        x: 10 + (index % GRID_SIZE) * GRID_STEP,
        y: 10 + Math.floor(index / GRID_SIZE) * GRID_STEP
      },
      vitalRadius: 5
    })
  );
}

describe('evaluateStoredPlacement with a large bed', () => {
  it('detects a collision with the 900th crop of 1000', () => {
    const crops = buildGrid(1000);
    const target = crops[899].position;

    const evaluation = evaluateStoredPlacement(
      BED,
      { x: target.x + 3, y: target.y },
      5,
      crops
    );

    expect(evaluation.hasCollision).toBe(true);
  });
});

describe.each(['harvested', 'dead'] as const)(
  'a %s crop as an obstacle',
  (growthStatus) => {
    const terminal = buildCropPlacementItem({
      id: 'terminal',
      bedId: 'bed-a',
      position: { x: 50, y: 50 },
      vitalRadius: 10,
      growthStatus
    });

    it('blocks a placement on top of it', () => {
      expect(
        evaluateStoredPlacement(BED, { x: 55, y: 50 }, 10, [terminal])
          .hasCollision
      ).toBe(true);
    });

    it('ignores itself when it moves within its bed', () => {
      expect(
        evaluateStoredPlacement(
          BED,
          { x: 55, y: 50 },
          10,
          [terminal],
          'terminal'
        ).hasCollision
      ).toBe(false);
    });

    it('keeps a duplicate away from it', () => {
      const source = buildCropPlacementItem({
        id: 'source',
        bedId: 'bed-a',
        position: { x: 29, y: 29 },
        vitalRadius: 10
      });

      const [placement] = computeDuplicatePlacements(
        [source],
        { id: 'bed-1', width: 200, height: 200, shape: { kind: 'rectangle' } },
        [terminal]
      );

      expect(
        Math.hypot(
          placement.position.x - terminal.position.x,
          placement.position.y - terminal.position.y
        )
      ).toBeGreaterThanOrEqual(20);
    });
  }
);
