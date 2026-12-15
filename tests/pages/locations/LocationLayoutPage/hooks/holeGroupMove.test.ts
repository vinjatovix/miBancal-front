import { describe, expect, it } from 'vitest';

import { planHoleMove } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/holeGroupMove';
import type { PlantingBed } from '../../../../../src/types/PlantInstance/plantPlacementTypes';
import { buildCropPlacementItem } from '../../../../fixtures/plantInstances/buildPlantInstance';

const SEEDBED: PlantingBed = {
  id: 'bed-1',
  name: 'Semillero',
  width: 100,
  height: 100,
  shape: { kind: 'rectangle' },
  bedType: 'seedbed'
};

describe('planHoleMove', () => {
  it('allows moving hole crops in a seedbed even when their vital radii overlap with other crops', () => {
    const fixedCrop = buildCropPlacementItem({
      id: 'fixed-1',
      bedId: SEEDBED.id,
      position: { x: 50, y: 50 },
      vitalRadius: 10
    });
    const movingCrop1 = buildCropPlacementItem({
      id: 'm1',
      bedId: SEEDBED.id,
      position: { x: 10, y: 10 },
      vitalRadius: 10
    });
    const movingCrop2 = buildCropPlacementItem({
      id: 'm2',
      bedId: SEEDBED.id,
      position: { x: 10.2, y: 10 },
      vitalRadius: 10
    });

    const plan = planHoleMove(
      SEEDBED,
      [fixedCrop, movingCrop1, movingCrop2],
      new Set(['m1', 'm2']),
      { x: 38, y: 40 }
    );

    expect(plan.isValid).toBe(true);
    expect(plan.moves).toHaveLength(2);
    expect(plan.moves[0]).toEqual({
      id: 'm1',
      position: { x: 48, y: 50 }
    });
    expect(plan.moves[1]).toEqual({
      id: 'm2',
      position: { x: 48.2, y: 50 }
    });
  });

  it('rejects move when a moving crop lands on the exact position of a fixed crop', () => {
    const fixedCrop = buildCropPlacementItem({
      id: 'fixed-1',
      bedId: SEEDBED.id,
      position: { x: 50, y: 50 },
      vitalRadius: 10
    });
    const movingCrop = buildCropPlacementItem({
      id: 'm1',
      bedId: SEEDBED.id,
      position: { x: 10, y: 10 },
      vitalRadius: 10
    });

    const plan = planHoleMove(
      SEEDBED,
      [fixedCrop, movingCrop],
      new Set(['m1']),
      { x: 40, y: 40 }
    );

    expect(plan.isValid).toBe(false);
    expect(plan.moves).toEqual([]);
  });

  it('rejects move when any crop in the hole lands out of bounds (all or nothing)', () => {
    const movingCrop1 = buildCropPlacementItem({
      id: 'm1',
      bedId: SEEDBED.id,
      position: { x: 90, y: 50 },
      vitalRadius: 5
    });
    const movingCrop2 = buildCropPlacementItem({
      id: 'm2',
      bedId: SEEDBED.id,
      position: { x: 99.9, y: 50 },
      vitalRadius: 5
    });

    const plan = planHoleMove(
      SEEDBED,
      [movingCrop1, movingCrop2],
      new Set(['m1', 'm2']),
      { x: 1, y: 0 }
    );

    expect(plan.isValid).toBe(false);
    expect(plan.moves).toEqual([]);
  });
});
