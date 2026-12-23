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
  it.each([
    { name: 'collides with a crop of the bed', ignored: undefined, hit: true },
    { name: 'ignores the crop that moves', ignored: 'crop-a1', hit: false }
  ])('$name', ({ ignored, hit }) => {
    const { result } = renderHook(() =>
      useStoredPlacementEvaluation(cropsByBed)
    );

    const { hasCollision } = result.current(bed, { x: 55, y: 50 }, 10, ignored);

    expect(hasCollision).toBe(hit);
  });
});
