import { beforeEach, describe, expect, it, vi } from 'vitest';

import { loadBedCrops } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/cropDetails/cropDetailsLoader';
import { getAllPlantInstancesByBeds } from '../../../../../../src/services/plantInstances.service';
import { buildPlantInstance } from '../../../../../fixtures/plantInstances/buildPlantInstance';

vi.mock('../../../../../../src/services/plantInstances.service', () => ({
  getAllPlantInstancesByBeds: vi.fn()
}));

const mockedGetCrops = vi.mocked(getAllPlantInstancesByBeds);
const first = buildPlantInstance({ id: 'crop-1', bedId: 'bed-1' });
const second = buildPlantInstance({ id: 'crop-2', bedId: 'bed-2' });

describe('loadBedCrops', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockedGetCrops.mockResolvedValue({ data: [first, second] });
  });

  it('joins the beds requested at once in one call and splits the answer', async () => {
    const results = await Promise.all(
      ['bed-2', 'bed-1', 'bed-3'].map(loadBedCrops)
    );

    expect(mockedGetCrops.mock.calls).toEqual([[['bed-1', 'bed-2', 'bed-3']]]);
    expect(results).toEqual([
      { data: [second] },
      { data: [first] },
      { data: [] }
    ]);
  });

  it('rejects every bed when the call fails', async () => {
    mockedGetCrops.mockRejectedValue(new Error('offline'));

    const results = await Promise.allSettled(
      ['bed-1', 'bed-2'].map(loadBedCrops)
    );

    expect(results.map(({ status }) => status)).toEqual([
      'rejected',
      'rejected'
    ]);
  });
});
