import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { ResolvedBed } from '../../../../../src/components/beds/layout/utils/layoutTypes';
import { useLayoutPalettePlacement } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useLayoutPalettePlacement';
import { SEEDBED_TYPE, type BedType } from '../../../../../src/types/Bed/Bed';
import { buildPlantListItem } from '../../../../fixtures/plants/buildPlantListItem';

const plant = buildPlantListItem({ id: 'plant-1' });
const INSIDE = { x: 50, y: 50 };
const OUTSIDE = { x: 500, y: 500 };
const DAY_REQUIRED = 'Elige el día de siembra';

function setUp(sowingDay: string | null, bedType: BedType = 'in_ground') {
  const bed: ResolvedBed = {
    id: 'bed-a',
    name: 'Bancal A',
    bedType,
    width: 100,
    height: 100,
    shape: { kind: 'rectangle' },
    position: { x: 0, y: 0 },
    rotation: 0
  };
  const addCrops = vi.fn(() => ['new-crop']);
  const placeHole = vi.fn();
  const onAnnounceError = vi.fn();
  const { result } = renderHook(() =>
    useLayoutPalettePlacement({
      beds: [bed],
      evaluateStored: () => ({ hasCollision: false, isOutOfBounds: false }),
      addCrops,
      placeHole,
      onAnnounceError,
      onClearSelection: vi.fn(),
      sowingDay
    })
  );
  const drop = (point: typeof INSIDE) => {
    act(() => result.current.dragPalettePlant(plant));
    act(() => result.current.dropPlant(point, plant.id));
  };
  return { drop, addCrops, placeHole, onAnnounceError };
}

describe('useLayoutPalettePlacement sowing day', () => {
  it('sows the dropped plant on the received day', () => {
    const { drop, addCrops } = setUp('2026-12-04');

    drop(INSIDE);

    expect(addCrops).toHaveBeenCalledExactlyOnceWith([
      expect.objectContaining({ plantId: 'plant-1', sownAt: '2026-12-04' })
    ]);
  });

  it.each<BedType>(['in_ground', SEEDBED_TYPE])(
    'places nothing without a day and asks for one on a bed of type %s',
    (bedType) => {
      const { drop, addCrops, placeHole, onAnnounceError } = setUp(
        null,
        bedType
      );

      drop(INSIDE);

      expect(addCrops).not.toHaveBeenCalled();
      expect(placeHole).not.toHaveBeenCalled();
      expect(onAnnounceError).toHaveBeenCalledExactlyOnceWith(DAY_REQUIRED);
    }
  );

  it('asks for no day when the plant is dropped outside the beds', () => {
    const { drop, onAnnounceError } = setUp(null);

    drop(OUTSIDE);

    expect(onAnnounceError).not.toHaveBeenCalled();
  });
});
