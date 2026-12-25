import { QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useHoleSowing } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useHoleSowing';
import { getPlantById } from '../../../../../src/services/plants.service';
import type { Plant } from '../../../../../src/types/Plants/Plant';
import { buildPlant } from '../../../../fixtures/plants/buildPlant';
import { createTestQueryClient } from '../../../../test-utils/createTestQueryClient';

vi.mock('../../../../../src/services/plants.service', () => ({
  getPlantById: vi.fn()
}));

const SEEDS_BY_PLANT: Readonly<Record<string, number>> = {
  'plant-1': 4,
  'plant-2': 6
};

function buildPlantWithSeeds(id: string): Plant {
  const { phenology } = buildPlant();
  const seeds = SEEDS_BY_PLANT[id];
  return buildPlant({
    id,
    phenology: {
      ...phenology,
      sowing: { ...phenology.sowing, seedsPerHole: { min: seeds, max: seeds } }
    }
  });
}

function setup(initialPlantId: string | null) {
  const queryClient = createTestQueryClient();
  return renderHook(
    ({ plantId }: { readonly plantId: string | null }) =>
      useHoleSowing({
        addCrops: vi.fn(() => []),
        onAnnounceError: vi.fn(),
        cropsByBed: new Map(),
        plantId,
        sowingDay: '2026-12-04'
      }),
    {
      initialProps: { plantId: initialPlantId },
      wrapper: ({ children }) => (
        <QueryClientProvider client={queryClient}>
          {children}
        </QueryClientProvider>
      )
    }
  );
}

describe('useHoleSowing with the plant of the layout', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getPlantById).mockImplementation(async (id) =>
      buildPlantWithSeeds(id)
    );
  });

  it('proposes the seeds of the given plant', async () => {
    const { result, rerender } = setup('plant-1');
    await waitFor(() => expect(result.current.seedsText).toBe('4'));

    rerender({ plantId: 'plant-2' });

    await waitFor(() => expect(result.current.seedsText).toBe('6'));
  });

  it('does not use the previous plant when the given plant is released', async () => {
    const { result, rerender } = setup('plant-1');
    act(() => result.current.choosePlant('plant-1'));
    await waitFor(() => expect(result.current.seedsText).toBe('4'));

    rerender({ plantId: null });

    expect(result.current.seedsText).toBe('1');
  });

  it('resets the seeds and the lot when a plant is chosen', async () => {
    const { result } = setup('plant-1');
    await waitFor(() => expect(result.current.seedsText).toBe('4'));
    act(() => {
      result.current.setSeedsText('9');
      result.current.setSeedLotId('lot-1');
    });
    expect(result.current.seedsText).toBe('9');
    expect(result.current.seedLotId).toBe('lot-1');

    act(() => result.current.choosePlant('plant-1'));

    expect(result.current.seedsText).toBe('4');
    expect(result.current.seedLotId).toBeNull();
  });
});
