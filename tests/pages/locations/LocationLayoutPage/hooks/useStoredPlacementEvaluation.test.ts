import { renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { useStoredPlacementEvaluation } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useStoredPlacementEvaluation';
import { buildResolvedBed } from '../../../../fixtures/layoutTouchFixtures';
import { buildCropPlacementItem } from '../../../../fixtures/plantInstances/buildPlantInstance';

const bed = buildResolvedBed({
  id: 'bed-a',
  name: 'Bancal A',
  width: 100,
  height: 100,
  position: { x: 0, y: 0 }
});

const crop = buildCropPlacementItem({
  id: 'crop-a1',
  bedId: 'bed-a',
  position: { x: 50, y: 50 },
  vitalRadius: 10
});

const cropsByBed = new Map([['bed-a', [crop]]]);

describe('useStoredPlacementEvaluation', () => {
  it('collides with a crop of the bed', () => {
    const { result } = renderHook(() =>
      useStoredPlacementEvaluation(cropsByBed)
    );

    expect(result.current(bed, { x: 55, y: 50 }, 10).hasCollision).toBe(true);
  });

  it('is free away from the crops', () => {
    const { result } = renderHook(() =>
      useStoredPlacementEvaluation(cropsByBed)
    );

    expect(result.current(bed, { x: 80, y: 50 }, 10).hasCollision).toBe(false);
  });
});
