import { describe, expect, it } from 'vitest';

import {
  generateHexagonalHoleCandidates,
  placeHoleSeeds
} from '../../../../src/shared/utils/sowingHole/holeLayout';
import { evaluateHoleSowing } from '../../../../src/shared/utils/sowingHole/holeSowingEvaluation';
import type {
  CropGrowthStatusView,
  CropPlacementItem,
  PlantingBed
} from '../../../../src/types/PlantInstance/plantPlacementTypes';
import { buildCropPlacementItem } from '../../../fixtures/plantInstances/buildPlantInstance';

const SEEDBED: PlantingBed = {
  id: 'seedbed-1',
  name: 'Semillero 1',
  width: 50,
  height: 50,
  shape: { kind: 'rectangle' },
  bedType: 'seedbed'
};

const CENTER = { x: 25, y: 25 };

function cropsOnEveryCandidate(
  growthStatus: CropGrowthStatusView
): readonly CropPlacementItem[] {
  return generateHexagonalHoleCandidates(CENTER).map((position, index) =>
    buildCropPlacementItem({
      id: `crop-${index}`,
      bedId: SEEDBED.id,
      position,
      growthStatus
    })
  );
}

describe('evaluateHoleSowing', () => {
  it('reports a hole whose mark does not fit in the bed', () => {
    expect(evaluateHoleSowing(SEEDBED, { x: 0.5, y: 25 }, 1, [])).toEqual({
      status: 'out-of-bounds',
      positions: []
    });
  });

  it('places every seed of a free hole', () => {
    const result = evaluateHoleSowing(SEEDBED, CENTER, 3, []);

    expect(result.status).toBe('free');
    expect(result.positions).toEqual(placeHoleSeeds(CENTER, 3, () => true));
  });

  it('moves a seed away from a crop on the hole centre', () => {
    const crop = buildCropPlacementItem({
      bedId: SEEDBED.id,
      position: CENTER
    });

    const result = evaluateHoleSowing(SEEDBED, CENTER, 1, [crop]);

    expect(result.status).toBe('free');
    expect(result.positions).toHaveLength(1);
    expect(result.positions[0]).not.toEqual(CENTER);
  });

  it.each(['planted', 'dead'] as const)(
    'reports a collision when %s crops fill every candidate',
    (growthStatus) => {
      expect(
        evaluateHoleSowing(
          SEEDBED,
          CENTER,
          1,
          cropsOnEveryCandidate(growthStatus)
        )
      ).toEqual({ status: 'collision', positions: [] });
    }
  );
});
