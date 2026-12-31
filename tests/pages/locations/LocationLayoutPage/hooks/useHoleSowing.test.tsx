import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  useHoleSowing,
  type SowingPlantItem
} from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useHoleSowing';
import { usePlant } from '../../../../../src/pages/plants/hooks/usePlant';
import { t } from '../../../../../src/i18n/core/t';
import { CROP_ORIGINS } from '../../../../../src/shared/utils/cropOrigin';
import type {
  LayoutCreateInput,
  PlantingBed
} from '../../../../../src/types/PlantInstance/plantPlacementTypes';

vi.mock('../../../../../src/pages/plants/hooks/usePlant', () => ({
  usePlant: vi.fn()
}));

const mockedUsePlant = vi.mocked(usePlant);

const SEEDBED: PlantingBed = {
  id: 'bed-1',
  name: 'Semillero 1',
  width: 100,
  height: 100,
  shape: { kind: 'rectangle' },
  bedType: 'seedbed'
};

const PLANT: SowingPlantItem = {
  plantId: 'plant-1',
  commonName: 'Tomate',
  scientificName: 'Solanum lycopersicum',
  vitalRadius: 5
};

const DAY = '2026-12-04';

function setUp() {
  const addCrops = vi.fn((inputs) =>
    inputs.map((i: { id?: string }) => i.id ?? 'crop-id')
  );
  const onAnnounceError = vi.fn();
  const cropsByBed = new Map();

  const hook = renderHook(() =>
    useHoleSowing({ addCrops, onAnnounceError, cropsByBed, sowingDay: DAY })
  );

  return { hook, addCrops, onAnnounceError };
}

describe('useHoleSowing plant selection and proposed value', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('proposes the min seeds from plant phenology', () => {
    mockedUsePlant.mockReturnValue({
      data: {
        id: 'plant-1',
        phenology: {
          sowing: {
            seedsPerHole: { min: 4 }
          }
        }
      },
      isLoading: false,
      isError: false
    } as ReturnType<typeof usePlant>);

    const { hook } = setUp();
    act(() => {
      hook.result.current.choosePlant('plant-1');
    });

    expect(hook.result.current.seedsText).toBe('4');
    expect(hook.result.current.isValid).toBe(true);
  });

  it('proposes 1 when plant read fails', () => {
    mockedUsePlant.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true
    } as ReturnType<typeof usePlant>);

    const { hook } = setUp();
    act(() => {
      hook.result.current.choosePlant('plant-1');
    });

    expect(hook.result.current.seedsText).toBe('1');
    expect(hook.result.current.isValid).toBe(true);
  });

  it('discards edited seedsText when choosing another plant', () => {
    mockedUsePlant.mockReturnValue({
      data: {
        id: 'plant-1',
        phenology: { sowing: { seedsPerHole: { min: 3 } } }
      },
      isLoading: false,
      isError: false
    } as ReturnType<typeof usePlant>);

    const { hook } = setUp();
    act(() => {
      hook.result.current.choosePlant('plant-1');
    });
    act(() => {
      hook.result.current.setSeedsText('12');
    });
    expect(hook.result.current.seedsText).toBe('12');

    act(() => {
      hook.result.current.choosePlant('plant-2');
    });

    expect(hook.result.current.seedsText).toBe('3');
  });
});

describe('useHoleSowing placeHole', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockedUsePlant.mockReturnValue({
      data: {
        id: 'plant-1',
        phenology: { sowing: { seedsPerHole: { min: 3 } } }
      },
      isLoading: false,
      isError: false
    } as ReturnType<typeof usePlant>);
  });

  it('places 3 inputs sharing one holeId in a single call to addCrops', () => {
    const { hook, addCrops } = setUp();
    act(() => {
      hook.result.current.choosePlant('plant-1');
    });

    let result;
    act(() => {
      result = hook.result.current.placeHole(
        { x: 50, y: 50 },
        SEEDBED,
        PLANT,
        'lot-123'
      );
    });

    expect(result).not.toBeNull();
    expect(addCrops).toHaveBeenCalledTimes(1);
    const inputs = addCrops.mock.calls[0][0];
    expect(inputs).toHaveLength(3);
    const holeId = inputs[0].holeId;
    expect(holeId).toBeDefined();
    expect(inputs.every((i: { holeId: string }) => i.holeId === holeId)).toBe(
      true
    );
    expect(
      inputs.every((i: { seedLotId: string }) => i.seedLotId === 'lot-123')
    ).toBe(true);
  });

  it.each([
    ['confirms the sowing of every seed', CROP_ORIGINS.seed, true],
    ['confirms no sowing without an origin', undefined, undefined]
  ])('%s', (_label, origin, sownHere) => {
    const { hook, addCrops } = setUp();
    act(() => {
      hook.result.current.choosePlant('plant-1');
    });

    act(() => {
      hook.result.current.placeHole({ x: 50, y: 50 }, SEEDBED, {
        ...PLANT,
        origin
      });
    });

    const [inputs] = addCrops.mock.calls[0];
    expect(inputs.map((input: LayoutCreateInput) => input.sownHere)).toEqual(
      Array(3).fill(sownHere)
    );
  });

  it('does not add anything when plant is loading or seedsText is invalid', () => {
    mockedUsePlant.mockReturnValue({
      data: undefined,
      isLoading: true,
      isError: false
    } as ReturnType<typeof usePlant>);

    const { hook, addCrops } = setUp();
    act(() => {
      hook.result.current.choosePlant('plant-1');
    });

    expect(hook.result.current.isLoading).toBe(true);

    let result;
    act(() => {
      result = hook.result.current.placeHole({ x: 50, y: 50 }, SEEDBED, PLANT);
    });

    expect(result).toBeNull();
    expect(addCrops).not.toHaveBeenCalled();
  });

  it('rejects a hole whose 3 cm mark crosses the bed edge', () => {
    const { hook, addCrops, onAnnounceError } = setUp();
    act(() => {
      hook.result.current.choosePlant('plant-1');
    });

    act(() => {
      hook.result.current.placeHole({ x: 1, y: 50 }, SEEDBED, PLANT);
    });

    expect(addCrops).not.toHaveBeenCalled();
    expect(onAnnounceError).toHaveBeenCalledWith(
      t('bed.placement.announce_out_of_bounds')
    );
  });

  it('places a hole whose 3 cm mark fits inside the bed', () => {
    const { hook, addCrops } = setUp();
    act(() => {
      hook.result.current.choosePlant('plant-1');
    });

    act(() => {
      hook.result.current.placeHole({ x: 2, y: 50 }, SEEDBED, PLANT);
    });

    expect(addCrops).toHaveBeenCalledTimes(1);
  });

  it('announces out of bounds when hole center is outside the bed', () => {
    const { hook, addCrops, onAnnounceError } = setUp();
    act(() => {
      hook.result.current.choosePlant('plant-1');
    });

    act(() => {
      hook.result.current.placeHole({ x: 150, y: 50 }, SEEDBED, PLANT);
    });

    expect(addCrops).not.toHaveBeenCalled();
    expect(onAnnounceError).toHaveBeenCalledWith(
      expect.stringContaining('fuera del bancal')
    );
  });
});

describe('useHoleSowing seed lot selection and placement', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockedUsePlant.mockReturnValue({
      data: {
        id: 'plant-1',
        phenology: { sowing: { seedsPerHole: { min: 3 } } }
      },
      isLoading: false,
      isError: false
    } as ReturnType<typeof usePlant>);
  });

  it('starts with no seed lot selected by default', () => {
    const { hook } = setUp();

    expect(hook.result.current.seedLotId).toBeNull();
  });

  it('discards seedLotId when choosing another plant', () => {
    const { hook } = setUp();
    act(() => {
      hook.result.current.choosePlant('plant-1');
      hook.result.current.setSeedLotId('lot-1');
    });
    expect(hook.result.current.seedLotId).toBe('lot-1');

    act(() => {
      hook.result.current.choosePlant('plant-2');
    });

    expect(hook.result.current.seedLotId).toBeNull();
  });

  it('preserves the active seed lot for each hole placed under it', () => {
    const { hook, addCrops } = setUp();
    act(() => {
      hook.result.current.choosePlant('plant-1');
      hook.result.current.setSeedLotId('lot-1');
    });

    act(() => {
      hook.result.current.placeHole({ x: 20, y: 20 }, SEEDBED, PLANT);
    });

    const firstCallInputs = addCrops.mock.calls[0][0];
    expect(firstCallInputs[0].seedLotId).toBe('lot-1');

    act(() => {
      hook.result.current.setSeedLotId('lot-2');
    });

    act(() => {
      hook.result.current.placeHole({ x: 40, y: 20 }, SEEDBED, PLANT);
    });

    const secondCallInputs = addCrops.mock.calls[1][0];
    expect(secondCallInputs[0].seedLotId).toBe('lot-2');

    act(() => {
      hook.result.current.setSeedLotId(null);
    });

    act(() => {
      hook.result.current.placeHole({ x: 60, y: 20 }, SEEDBED, PLANT);
    });

    const thirdCallInputs = addCrops.mock.calls[2][0];
    expect(thirdCallInputs[0].seedLotId).toBeUndefined();
  });
});

describe('useHoleSowing seedCount', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockedUsePlant.mockReturnValue({
      data: {
        id: 'plant-1',
        phenology: { sowing: { seedsPerHole: { min: 3 } } }
      },
      isLoading: false,
      isError: false
    } as ReturnType<typeof usePlant>);
  });

  it('exposes the current proposed value without a chosen plant', () => {
    const { hook } = setUp();

    expect(hook.result.current.seedCount).toBe(1);
  });

  it('exposes null while the plant record loads', () => {
    mockedUsePlant.mockReturnValue({
      data: undefined,
      isLoading: true,
      isError: false
    } as ReturnType<typeof usePlant>);
    const { hook } = setUp();

    act(() => {
      hook.result.current.choosePlant('plant-1');
    });

    expect(hook.result.current.seedCount).toBeNull();
  });

  it('exposes the proposed value once the plant record loads', () => {
    const { hook } = setUp();

    act(() => {
      hook.result.current.choosePlant('plant-1');
    });

    expect(hook.result.current.seedCount).toBe(3);
  });

  it.each([
    ['abc', null],
    ['4', 4]
  ])('exposes %s typed seeds as %s', (text, expected) => {
    const { hook } = setUp();
    act(() => {
      hook.result.current.choosePlant('plant-1');
    });

    act(() => {
      hook.result.current.setSeedsText(text);
    });

    expect(hook.result.current.seedCount).toBe(expected);
  });
});
