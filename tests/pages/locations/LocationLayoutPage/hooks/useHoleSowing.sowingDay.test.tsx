import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useHoleSowing } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useHoleSowing';
import { getPlantById } from '../../../../../src/services/plants.service';
import { SEEDBED_TYPE } from '../../../../../src/types/Bed/Bed';
import type {
  LayoutCreateInput,
  PlantingBed
} from '../../../../../src/types/PlantInstance/plantPlacementTypes';
import { buildRectangleShape } from '../../../../fixtures/beds/buildBedShape';
import { buildPlant } from '../../../../fixtures/plants/buildPlant';
import { createTestQueryClient } from '../../../../test-utils/createTestQueryClient';
import { createProvidersWrapper } from '../../../../test-utils/providersWrapper';

vi.mock('../../../../../src/services/plants.service', () => ({
  getPlantById: vi.fn()
}));

const SEEDBED: PlantingBed = {
  id: 'bed-1',
  width: 100,
  height: 100,
  shape: buildRectangleShape(),
  bedType: SEEDBED_TYPE
};

async function sowHole(sowingDay: string | null) {
  const addCrops = vi.fn((inputs: readonly LayoutCreateInput[]) =>
    inputs.map((_input, index) => `seed-${index}`)
  );
  const onAnnounceError = vi.fn();
  const queryClient = createTestQueryClient();
  const { result } = renderHook(
    () =>
      useHoleSowing({
        addCrops,
        onAnnounceError,
        cropsByBed: new Map(),
        plantId: 'plant-1',
        sowingDay
      }),
    { wrapper: createProvidersWrapper(queryClient) }
  );
  await waitFor(() => expect(result.current.isLoading).toBe(false));
  act(() => result.current.setSeedsText('3'));
  let ids: readonly string[] | null = null;
  act(() => {
    ids = result.current.placeHole({ x: 50, y: 50 }, SEEDBED, {
      plantId: 'plant-1',
      commonName: 'Tomate',
      vitalRadius: 5
    });
  });
  return { ids, addCrops, onAnnounceError };
}

describe('useHoleSowing sowing day', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getPlantById).mockImplementation(async (id) =>
      buildPlant({ id })
    );
  });

  it('gives every seed of the hole the received day', async () => {
    const { ids, addCrops } = await sowHole('2026-12-04');

    expect(ids).toHaveLength(3);
    const [inputs] = addCrops.mock.calls[0];
    expect(inputs.map((input) => input.sownAt)).toEqual([
      '2026-12-04',
      '2026-12-04',
      '2026-12-04'
    ]);
  });

  it('sows no hole without a day and asks for one', async () => {
    const { ids, addCrops, onAnnounceError } = await sowHole(null);

    expect(ids).toBeNull();
    expect(addCrops).not.toHaveBeenCalled();
    expect(onAnnounceError).toHaveBeenCalledExactlyOnceWith(
      'Elige el día de siembra'
    );
  });
});
