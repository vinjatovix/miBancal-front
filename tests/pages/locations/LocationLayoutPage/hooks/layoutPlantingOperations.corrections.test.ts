import { beforeEach, describe, expect, it, vi } from 'vitest';

import { batchUpdateCrops } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/layoutPlantingOperations';
import { batchUpdatePlantInstances } from '../../../../../src/services/plantInstances.service';
import { buildPlantInstance } from '../../../../fixtures/plantInstances/buildPlantInstance';

vi.mock('../../../../../src/services/plantInstances.service', () => ({
  batchPlacePlantInstances: vi.fn(),
  batchRemovePlantInstances: vi.fn(),
  batchUpdatePlantInstances: vi.fn()
}));

const mockedUpdate = vi.mocked(batchUpdatePlantInstances);

describe('batchUpdateCrops with corrections', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockedUpdate.mockResolvedValue({
      data: [
        buildPlantInstance({ id: 'a', version: 4 }),
        buildPlantInstance({ id: 'b', version: 9 })
      ]
    });
  });

  it('sends the sowing day only for the corrected crop', async () => {
    await batchUpdateCrops([
      { id: 'a', version: 3, sownAt: '2026-12-04' },
      { id: 'b', version: 8, position: { x: 1, y: 2 } }
    ]);

    expect(mockedUpdate).toHaveBeenCalledWith({
      items: [
        { id: 'a', version: 3, sownAt: '2026-12-04' },
        { id: 'b', version: 8, position: { x: 1, y: 2 } }
      ]
    });
  });

  it('returns the new version of each crop', async () => {
    const versions = await batchUpdateCrops([
      { id: 'a', version: 3, sownAt: '2026-12-04' },
      { id: 'b', version: 8, sownAt: '2026-12-04' }
    ]);

    expect(versions).toEqual(
      new Map([
        ['a', 4],
        ['b', 9]
      ])
    );
  });

  it('sends nothing without updates', async () => {
    expect((await batchUpdateCrops([])).size).toBe(0);
    expect(mockedUpdate).not.toHaveBeenCalled();
  });
});
