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

const TEXTS = { seedLotId: 'lot-1', variety: 'Raf', notes: 'Junto al muro' };
const NEW_CROP = {
  id: 'a',
  plantId: 'plant-1',
  position: { x: 1, y: 2 },
  growthStatus: 'seeded',
  sownAt: '2026-12-04'
} as const;

describe('crop operations with the seed lot, the variety and the notes', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(batchUpdatePlantInstances).mockResolvedValue({ data: [] });
    vi.mocked(batchPlacePlantInstances).mockResolvedValue({ data: [] });
  });

  it('creates crops with the three values and without them', async () => {
    await batchCreateCrops('bed-1', [
      { ...NEW_CROP, ...TEXTS },
      { ...NEW_CROP, id: 'b' }
    ]);

    const [[request]] = vi.mocked(batchPlacePlantInstances).mock.calls;
    expect(request.items).toStrictEqual([
      { ...NEW_CROP, ...TEXTS },
      { ...NEW_CROP, id: 'b' }
    ]);
  });

  it.each([
    ['their values', TEXTS],
    [
      'null for the erased ones',
      { seedLotId: null, variety: null, notes: null }
    ],
    ['only the corrected one', { notes: null }]
  ])('updates crops with %s', async (_, changes) => {
    await batchUpdateCrops([{ id: 'a', version: 3, ...changes }]);

    const [[request]] = vi.mocked(batchUpdatePlantInstances).mock.calls;
    expect(request.items).toStrictEqual([{ id: 'a', version: 3, ...changes }]);
  });
});
