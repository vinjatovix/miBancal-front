import { renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { usePlantNumbers } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/usePlantNumbers';
import type { CropPlacementItem } from '../../../../../src/types/PlantInstance/plantPlacementTypes';
import { buildCropPlacementItem } from '../../../../fixtures/plantInstances/buildPlantInstance';

function crop(plantId: string, overrides: Partial<CropPlacementItem> = {}) {
  return buildCropPlacementItem({
    id: `crop-${plantId}`,
    plantId,
    enteredAt: '2026-10-01',
    ...overrides
  });
}

type Sources = Parameters<typeof usePlantNumbers>[0];

function sources(
  saved: readonly CropPlacementItem[],
  draft: readonly CropPlacementItem[] = saved,
  unplaced: readonly CropPlacementItem[] = []
): Sources {
  return {
    cropsByBed: new Map([['bed-1', saved]]),
    draftCropsByBed: new Map([['bed-1', draft]]),
    unplacedByBed: new Map([['bed-1', unplaced]])
  };
}

function renderNumbers(initialProps: Sources) {
  return renderHook(usePlantNumbers, { initialProps });
}

describe('usePlantNumbers', () => {
  it('gives one number to the same plant in two beds', () => {
    const { result } = renderNumbers({
      ...sources([]),
      cropsByBed: new Map([
        ['bed-1', [crop('garlic')]],
        ['bed-2', [crop('garlic'), crop('tomato')]]
      ])
    });

    expect([...result.current]).toEqual([
      ['garlic', 1],
      ['tomato', 2]
    ]);
  });

  it('keeps the numbers of two new plants after they are saved', () => {
    const garlic = crop('garlic');
    const zucchini = crop('zucchini', { isNew: true, enteredAt: undefined });
    const basil = crop('basil', { isNew: true, enteredAt: undefined });
    const { result, rerender } = renderNumbers(
      sources([garlic], [garlic, zucchini])
    );
    rerender(sources([garlic], [garlic, zucchini, basil]));

    const savedCrops = [
      crop('basil', { enteredAt: '2026-01-01' }),
      crop('zucchini', { enteredAt: '2026-02-01' }),
      garlic
    ];
    rerender(sources(savedCrops));

    expect(result.current.get('garlic')).toBe(1);
    expect(result.current.get('zucchini')).toBe(2);
    expect(result.current.get('basil')).toBe(3);
  });

  it('keeps the other numbers when a plant leaves the plan', () => {
    const { result, rerender } = renderNumbers(
      sources([crop('garlic'), crop('tomato')])
    );

    rerender(sources([crop('tomato')]));

    expect(result.current.get('tomato')).toBe(2);
  });

  it('counts the crops without a place so placing one changes nothing', () => {
    const { result, rerender } = renderNumbers(
      sources([crop('tomato')], [crop('tomato')], [crop('garlic')])
    );
    const before = result.current;

    rerender(sources([crop('tomato'), crop('garlic')]));

    expect(result.current).toBe(before);
    expect(result.current.get('garlic')).toBe(1);
  });
});
