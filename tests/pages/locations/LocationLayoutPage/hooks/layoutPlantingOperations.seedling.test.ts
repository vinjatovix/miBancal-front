import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  batchCreateCrops,
  batchUpdateCrops
} from '../../../../../src/pages/locations/LocationLayoutPage/hooks/layoutPlantingOperations';
import {
  batchPlacePlantInstances,
  batchUpdatePlantInstances
} from '../../../../../src/services/plantInstances.service';

vi.mock('../../../../../src/services/plantInstances.service', () => ({
  batchPlacePlantInstances: vi.fn(),
  batchRemovePlantInstances: vi.fn(),
  batchUpdatePlantInstances: vi.fn()
}));

const NEW_CROP = {
  id: 'a',
  plantId: 'plant-1',
  position: { x: 1, y: 2 },
  growthStatus: 'seeded',
  sownAt: '2026-12-04'
} as const;

describe('crop operations with bought seedlings', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(batchUpdatePlantInstances).mockResolvedValue({ data: [] });
    vi.mocked(batchPlacePlantInstances).mockResolvedValue({ data: [] });
  });

  it('creates crops with the data of the seedling and without it', async () => {
    const seedling = {
      ...NEW_CROP,
      boughtSeedling: { plantedAt: '2026-12-10', sownAtEstimated: true }
    } as const;

    await batchCreateCrops('bed-1', [seedling, { ...NEW_CROP, id: 'b' }]);

    const [[request]] = vi.mocked(batchPlacePlantInstances).mock.calls;
    expect(request.items).toStrictEqual([seedling, { ...NEW_CROP, id: 'b' }]);
  });

  it('creates crops with a confirmed sowing', async () => {
    const confirmed = { ...NEW_CROP, sownHere: true } as const;

    await batchCreateCrops('bed-1', [confirmed]);

    const [[request]] = vi.mocked(batchPlacePlantInstances).mock.calls;
    expect(request.items).toStrictEqual([confirmed]);
  });

  it.each([
    ['a new mark', { boughtSeedling: { plantedAt: '2026-12-10' } }],
    ['a certain date', { boughtSeedling: { sownAtEstimated: false } }],
    ['null without the mark', { boughtSeedling: null }],
    ['a confirmed sowing', { sownHere: true }],
    ['a sowing that is no longer confirmed', { sownHere: false }]
  ])('updates crops with %s', async (_, changes) => {
    await batchUpdateCrops([{ id: 'a', version: 3, ...changes }]);

    const [[request]] = vi.mocked(batchUpdatePlantInstances).mock.calls;
    expect(request.items).toStrictEqual([{ id: 'a', version: 3, ...changes }]);
  });
});
