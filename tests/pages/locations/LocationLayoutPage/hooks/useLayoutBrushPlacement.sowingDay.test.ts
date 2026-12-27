import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { ResolvedBed } from '../../../../../src/components/beds/layout/utils/layoutTypes';
import '../../../../../src/i18n/messages/beds';
import { useLayoutBrushPlacement } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useLayoutBrushPlacement';
import { SEEDBED_TYPE, type BedType } from '../../../../../src/types/Bed/Bed';
import type { LayoutCreateInput } from '../../../../../src/types/PlantInstance/plantPlacementTypes';
import { buildPlantListItem } from '../../../../fixtures/plants/buildPlantListItem';

const plant = buildPlantListItem({
  id: 'plant-1',
  traits: { ...buildPlantListItem().traits, spacingCm: { min: 20, max: 40 } }
});
const THREE_WEEKS_AGO = '2026-12-04';
const YESTERDAY = '2026-12-24';
const DAY_REQUIRED = 'Elige el día de siembra';

function setUp(initialDay: string | null, bedType: BedType = 'in_ground') {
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
  const addCrops = vi.fn<(inputs: readonly LayoutCreateInput[]) => void>();
  const placeHole = vi.fn();
  const announcers = {
    onAnnounceSuccess: vi.fn(),
    onAnnounceWarning: vi.fn(),
    onAnnounceError: vi.fn()
  };
  const { result, rerender } = renderHook(
    ({ sowingDay }: { readonly sowingDay: string | null }) =>
      useLayoutBrushPlacement({
        isEnabled: true,
        beds: [bed],
        cropsByBed: new Map(),
        activePlant: plant,
        activeBedId: null,
        addCrops,
        placeHole,
        ...announcers,
        sowingDay
      }),
    { initialProps: { sowingDay: initialDay } }
  );
  const press = () =>
    act(() => result.current.handlePointerDown({ x: 10, y: 50 }));
  const release = () => {
    act(() => result.current.handlePointerMove({ x: 90, y: 50 }));
    act(() => result.current.handlePointerUp());
  };
  const setDay = (sowingDay: string | null) => rerender({ sowingDay });
  return { result, press, release, setDay, addCrops, placeHole, ...announcers };
}

function daysOfStroke(
  addCrops: ReturnType<typeof setUp>['addCrops'],
  stroke: number
): readonly string[] {
  const [inputs] = addCrops.mock.calls[stroke];
  return [...new Set(inputs.map((input) => input.sownAt))];
}

describe('useLayoutBrushPlacement sowing day', () => {
  it('sows each stroke on the day of that moment', () => {
    const { press, release, setDay, addCrops } = setUp(THREE_WEEKS_AGO);

    press();
    release();
    setDay(YESTERDAY);
    press();
    release();

    expect(daysOfStroke(addCrops, 0)).toEqual([THREE_WEEKS_AGO]);
    expect(daysOfStroke(addCrops, 1)).toEqual([YESTERDAY]);
  });

  it('starts no stroke without a day and asks for one', () => {
    const { result, press, release, addCrops, onAnnounceError } = setUp(null);

    press();
    expect(result.current.isDrawing).toBe(false);
    release();

    expect(addCrops).not.toHaveBeenCalled();
    expect(onAnnounceError).toHaveBeenCalledExactlyOnceWith(DAY_REQUIRED);
  });

  it.each<BedType>(['in_ground', SEEDBED_TYPE])(
    'asks once for the day when it is emptied during a stroke on a bed of type %s',
    (bedType) => {
      const {
        result,
        press,
        release,
        setDay,
        addCrops,
        placeHole,
        onAnnounceError,
        onAnnounceWarning
      } = setUp(YESTERDAY, bedType);
      press();
      setDay(null);

      release();

      expect(result.current.isDrawing).toBe(false);
      expect(addCrops).not.toHaveBeenCalled();
      expect(placeHole).not.toHaveBeenCalled();
      expect(onAnnounceError).toHaveBeenCalledExactlyOnceWith(DAY_REQUIRED);
      expect(onAnnounceWarning).not.toHaveBeenCalled();
    }
  );
});
