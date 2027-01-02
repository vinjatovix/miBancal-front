import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { LAYOUT_MODES } from '../../../../../src/components/beds/layout/utils/layoutTypes';
import { usePlantLegend } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/usePlantLegend';
import { buildCropPlacementItem } from '../../../../fixtures/plantInstances/buildPlantInstance';
import { buildResolvedBed } from '../../../../fixtures/pdf/buildBedPdfExport';

type Params = Parameters<typeof usePlantLegend>[0];

const bedOne = buildResolvedBed({ id: 'bed-1', name: 'B1' });
const bedTwo = buildResolvedBed({ id: 'bed-2', name: 'B2' });

const params: Params = {
  numbers: new Map([
    ['garlic', 1],
    ['tomato', 2],
    ['lettuce', 3]
  ]),
  bed: bedOne,
  cropsByBed: new Map([
    [
      'bed-1',
      [
        buildCropPlacementItem({ id: 'a', plantId: 'lettuce' }),
        buildCropPlacementItem({ id: 'b', plantId: 'garlic' })
      ]
    ],
    ['bed-2', [buildCropPlacementItem({ id: 'c', plantId: 'lettuce' })]]
  ]),
  mode: LAYOUT_MODES.read,
  isShown: true
};

function renderLegend(overrides: Partial<Params> = {}) {
  return renderHook(usePlantLegend, {
    initialProps: { ...params, ...overrides }
  });
}

describe('usePlantLegend', () => {
  it('lists only the plants of the chosen bed with the numbers of the plan', () => {
    const { result } = renderLegend();

    expect(result.current.legend?.bedName).toBe('B1');
    expect(
      result.current.legend?.rows.map(({ number, plantId }) => [
        number,
        plantId
      ])
    ).toEqual([
      [1, 'garlic'],
      [3, 'lettuce']
    ]);
  });

  it('highlights a plant in its bed and clears it with a second press', () => {
    const { result } = renderLegend();

    act(() => result.current.legend?.onTogglePlant('lettuce'));
    expect(result.current.marks?.highlight).toEqual({
      bedId: 'bed-1',
      plantId: 'lettuce'
    });

    act(() => result.current.legend?.onTogglePlant('lettuce'));
    expect(result.current.marks?.highlight).toBeNull();
  });

  it('drops the highlight when another bed is chosen', () => {
    const { result, rerender } = renderLegend();
    act(() => result.current.legend?.onTogglePlant('lettuce'));

    rerender({ ...params, bed: bedTwo });

    expect(result.current.marks?.highlight).toBeNull();
  });

  it('drops the highlight while the legend is folded', () => {
    const { result } = renderLegend();
    act(() => result.current.legend?.onTogglePlant('lettuce'));

    act(() => result.current.legend?.onToggleExpanded());

    expect(result.current.legend?.isExpanded).toBe(false);
    expect(result.current.marks?.highlight).toBeNull();
  });

  it.each([
    ['without a chosen bed', { bed: undefined }],
    ['in a bed without plants', { cropsByBed: new Map() }],
    ['while planting', { mode: LAYOUT_MODES.plants }]
  ])('keeps the numbers and hides the legend %s', (_case, overrides) => {
    const { result } = renderLegend(overrides);

    expect(result.current.legend).toBeNull();
    expect(result.current.marks?.numbers).toBe(params.numbers);
  });

  it.each([
    ['the layer is off', { isShown: false }],
    ['the beds are being arranged', { mode: LAYOUT_MODES.position }]
  ])('draws no numbers when %s', (_case, overrides) => {
    const { result } = renderLegend(overrides);

    expect(result.current).toEqual({ marks: undefined, legend: null });
  });
});
