import { onlineManager } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { t } from '../../../../../src/i18n/core/t';
import '../../../../../src/i18n/messages/beds';
import { useHoleSowing } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useHoleSowing';
import { getPlantById } from '../../../../../src/services/plants.service';
import { SEEDBED_TYPE } from '../../../../../src/types/Bed/Bed';
import type { PlantingBed } from '../../../../../src/types/PlantInstance/plantPlacementTypes';
import type { Plant } from '../../../../../src/types/Plants/Plant';
import { buildRectangleShape } from '../../../../fixtures/beds/buildBedShape';
import { buildPlant } from '../../../../fixtures/plants/buildPlant';
import { createTestQueryClient } from '../../../../test-utils/createTestQueryClient';
import { createProvidersWrapper } from '../../../../test-utils/providersWrapper';

vi.mock('../../../../../src/services/plants.service', () => ({
  getPlantById: vi.fn()
}));

const mockedGetPlantById = vi.mocked(getPlantById);

const SEEDBED: PlantingBed = {
  id: 'bed-1',
  name: 'Semillero',
  width: 100,
  height: 100,
  shape: buildRectangleShape(),
  bedType: SEEDBED_TYPE
};
const CENTER = { x: 50, y: 50 };
const CHOSEN = 'plant-chosen';
const DRAGGED = 'plant-dragged';
const SEED_LOT = 'seed-lot-1';

function plantWithSeeds(id: string, min: number): Plant {
  const { phenology } = buildPlant();
  if (!phenology?.sowing) throw new Error('The base plant has no sowing data');
  const sowing = { ...phenology.sowing, seedsPerHole: { min, max: min } };
  return buildPlant({ id, phenology: { ...phenology, sowing } });
}

function plantWithoutSowing(id: string): Plant {
  return buildPlant({ id, phenology: undefined });
}

function servePlants(plants: Readonly<Record<string, Promise<Plant>>>): void {
  mockedGetPlantById.mockImplementation((id) => plants[id]);
}

function setUp({
  plantId = null,
  draggedPlantId = null
}: {
  readonly plantId?: string | null;
  readonly draggedPlantId?: string | null;
}) {
  const addCrops = vi.fn((inputs: readonly unknown[]) =>
    inputs.map((_input, index) => `seed-${index}`)
  );
  const onAnnounceError = vi.fn();
  const cropsByBed = new Map();
  const queryClient = createTestQueryClient();
  const { result } = renderHook(
    () =>
      useHoleSowing({
        addCrops,
        onAnnounceError,
        cropsByBed,
        plantId,
        draggedPlantId,
        sowingDay: '2026-12-04'
      }),
    { wrapper: createProvidersWrapper(queryClient) }
  );
  const sow = () => {
    let ids: readonly string[] | null = null;
    act(() => {
      ids = result.current.placeHole(CENTER, SEEDBED, {
        plantId: draggedPlantId ?? CHOSEN,
        commonName: 'Tomate',
        vitalRadius: 5
      });
    });
    return ids as readonly string[] | null;
  };
  const loadPlants = () =>
    waitFor(() => expect(queryClient.isFetching()).toBe(0));
  return { result, addCrops, onAnnounceError, sow, loadPlants };
}

beforeEach(() => {
  vi.clearAllMocks();
  servePlants({
    [CHOSEN]: Promise.resolve(plantWithSeeds(CHOSEN, 4)),
    [DRAGGED]: Promise.resolve(plantWithSeeds(DRAGGED, 2))
  });
});

afterEach(() => {
  onlineManager.setOnline(true);
});

describe('useHoleSowing with a plant dragged from the catalog', () => {
  it.each([
    ['another plant chosen', CHOSEN],
    ['no plant chosen', null]
  ])('sows the amount of the dragged plant with %s', async (_case, plantId) => {
    const { sow, loadPlants } = setUp({ plantId, draggedPlantId: DRAGGED });
    await loadPlants();

    expect(sow()).toHaveLength(2);
  });

  it('gives priority to a hand-typed number', async () => {
    const { result, sow, loadPlants } = setUp({
      plantId: CHOSEN,
      draggedPlantId: DRAGGED
    });
    await loadPlants();
    act(() => result.current.setSeedsText('7'));

    expect(sow()).toHaveLength(7);
  });

  it('does not sow with an invalid hand-typed number', async () => {
    const { result, addCrops, sow, loadPlants } = setUp({
      plantId: CHOSEN,
      draggedPlantId: DRAGGED
    });
    await loadPlants();
    act(() => result.current.setSeedsText('0'));

    expect(sow()).toBeNull();
    expect(addCrops).not.toHaveBeenCalled();
  });

  it('sows one seed when the plant has no sowing data', async () => {
    servePlants({ [DRAGGED]: Promise.resolve(plantWithoutSowing(DRAGGED)) });
    const { sow, loadPlants } = setUp({ draggedPlantId: DRAGGED });
    await loadPlants();

    expect(sow()).toHaveLength(1);
  });

  it('sows one seed when the plant fails to load', async () => {
    servePlants({ [DRAGGED]: Promise.reject(new Error('offline')) });
    const { sow, loadPlants } = setUp({ draggedPlantId: DRAGGED });
    await loadPlants();

    expect(sow()).toHaveLength(1);
  });

  it('warns instead of sowing while the amount is loading', () => {
    servePlants({ [DRAGGED]: new Promise(() => undefined) });
    const { addCrops, onAnnounceError, sow } = setUp({
      draggedPlantId: DRAGGED
    });

    expect(sow()).toBeNull();
    expect(addCrops).not.toHaveBeenCalled();
    expect(onAnnounceError).toHaveBeenCalledExactlyOnceWith(
      t('bed.placement.announce_seeds_loading')
    );
  });

  it('warns instead of sowing when the amount cannot be asked offline', () => {
    onlineManager.setOnline(false);
    const { onAnnounceError, sow } = setUp({ draggedPlantId: DRAGGED });

    expect(sow()).toBeNull();
    expect(mockedGetPlantById).not.toHaveBeenCalled();
    expect(onAnnounceError).toHaveBeenCalledExactlyOnceWith(
      t('bed.placement.announce_seeds_loading')
    );
  });

  it('sows the dragged plant while the chosen one is still loading', async () => {
    servePlants({
      [CHOSEN]: new Promise(() => undefined),
      [DRAGGED]: Promise.resolve(plantWithSeeds(DRAGGED, 2))
    });
    const { sow } = setUp({ plantId: CHOSEN, draggedPlantId: DRAGGED });

    await waitFor(() => expect(sow()).toHaveLength(2));
  });

  it('sows the hand-typed number while the amount is loading', () => {
    servePlants({ [DRAGGED]: new Promise(() => undefined) });
    const { result, onAnnounceError, sow } = setUp({
      plantId: CHOSEN,
      draggedPlantId: DRAGGED
    });
    act(() => result.current.setSeedsText('5'));

    expect(sow()).toHaveLength(5);
    expect(onAnnounceError).not.toHaveBeenCalled();
  });

  it('keeps showing the amount of the chosen plant', async () => {
    const { result, loadPlants } = setUp({
      plantId: CHOSEN,
      draggedPlantId: DRAGGED
    });
    await loadPlants();

    expect(result.current.seedsText).toBe('4');
  });

  it('sows the amount of the chosen plant without a drag', async () => {
    const { sow, loadPlants } = setUp({ plantId: CHOSEN });
    await loadPlants();

    expect(sow()).toHaveLength(4);
  });
});

describe('useHoleSowing with a seed lot chosen', () => {
  async function sowWithLot(draggedPlantId: string | null) {
    const { result, addCrops, sow, loadPlants } = setUp({
      plantId: CHOSEN,
      draggedPlantId
    });
    await loadPlants();
    act(() => result.current.setSeedLotId(SEED_LOT));
    sow();
    expect(result.current.seedLotId).toBe(SEED_LOT);
    return addCrops.mock.calls[0][0];
  }

  it('leaves the lot out of the seeds of another dragged plant', async () => {
    const seeds = await sowWithLot(DRAGGED);

    expect(seeds).toHaveLength(2);
    seeds.forEach((seed) => expect(seed).not.toHaveProperty('seedLotId'));
  });

  it.each([
    ['the chosen plant is dragged', CHOSEN],
    ['the chosen plant is sown without a drag', null]
  ])('keeps the lot when %s', async (_case, draggedPlantId) => {
    const seeds = await sowWithLot(draggedPlantId);

    expect(seeds).toHaveLength(4);
    seeds.forEach((seed) => expect(seed).toHaveProperty('seedLotId', SEED_LOT));
  });
});
