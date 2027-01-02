import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useReminderGardenLookup } from '../../../../src/pages/reminders/hooks/useReminderGardenLookup';
import { getBedList } from '../../../../src/services/beds.service';
import { getPlantsByIds } from '../../../../src/services/plants.service';
import {
  clearStoredToken,
  setStoredToken
} from '../../../../src/shared/auth/session';
import { bedKeys } from '../../../../src/shared/reactQuery/bedKeys';
import type { PlantLayoutInfo } from '../../../../src/types/Plants/PlantLayoutInfo';
import { VALID_TEST_TOKEN } from '../../../fixtures/auth/authFixtures';
import { buildPlantLayoutInfo } from '../../../fixtures/plants/buildPlantLayoutInfo';
import {
  buildGardenBed,
  buildGardenCrop,
  HARVESTED_CROP_ID,
  LETTUCE_PLANT_ID,
  SECOND_TOMATO_CROP_ID,
  TOMATO_PLANT_ID
} from '../../../fixtures/reminders/buildGardenBed';
import {
  REMINDER_BED_ID,
  REMINDER_CROP_ID,
  REMINDER_OTHER_BED_ID,
  REMINDER_USER_ID
} from '../../../fixtures/reminders/buildReminder';
import { createReminderHookHarness } from '../reminderHookHarness';

vi.mock('../../../../src/services/beds.service', () => ({
  getBedList: vi.fn()
}));
vi.mock('../../../../src/services/locations.service', () => ({
  getAllLocations: vi.fn().mockResolvedValue([])
}));

vi.mock('../../../../src/services/plants.service', () => ({
  getPlantsByIds: vi.fn()
}));

const mockedGetBedList = vi.mocked(getBedList);
const mockedGetPlantsByIds = vi.mocked(getPlantsByIds);

const DELETED_BED_ID = '5fa85f64-5717-4562-b3fc-2c963f66afa8';
const REMOVED_CROP_ID = '4a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c60';

function plantMap(
  plants: readonly PlantLayoutInfo[]
): ReadonlyMap<string, PlantLayoutInfo> {
  return new Map(plants.map((plant) => [plant.id, plant]));
}

function gardenBeds() {
  return [
    buildGardenBed({
      plantInstances: [
        buildGardenCrop(),
        buildGardenCrop({
          id: SECOND_TOMATO_CROP_ID,
          variety: undefined,
          sownAt: '2026-11-01',
          growthStatus: 'seeded'
        }),
        buildGardenCrop({
          id: HARVESTED_CROP_ID,
          plantId: LETTUCE_PLANT_ID,
          growthStatus: 'harvested'
        }),
        buildGardenCrop({ id: REMOVED_CROP_ID, instanceStatus: 'removed' })
      ]
    }),
    buildGardenBed({
      id: REMINDER_OTHER_BED_ID,
      name: 'Bancal Alto',
      plantInstances: [],
      location: { id: 'loc-a', name: 'Azotea' }
    }),
    buildGardenBed({
      id: DELETED_BED_ID,
      name: 'Bancal viejo',
      deleted: true,
      plantInstances: []
    })
  ];
}

function renderLookup() {
  const harness = createReminderHookHarness();
  const rendered = renderHook(() => useReminderGardenLookup(), {
    wrapper: harness.wrapper
  });
  return { ...rendered, queryClient: harness.queryClient };
}

beforeEach(() => {
  vi.clearAllMocks();
  clearStoredToken();
  setStoredToken(VALID_TEST_TOKEN);
  mockedGetBedList.mockResolvedValue(gardenBeds());
  mockedGetPlantsByIds.mockResolvedValue(
    plantMap([buildPlantLayoutInfo({ id: TOMATO_PLANT_ID })])
  );
});

describe('useReminderGardenLookup', () => {
  it('reads every bed with its location and crops in one request', async () => {
    const { result } = renderLookup();

    await waitFor(() => expect(result.current.status).toBe('success'));
    expect(mockedGetBedList).toHaveBeenCalledTimes(1);
    expect(mockedGetBedList).toHaveBeenCalledWith({
      include: 'location,plantInstances'
    });
  });

  it('reads the plant names in one call with sorted unique ids', async () => {
    const { result } = renderLookup();

    await waitFor(() => expect(result.current.status).toBe('success'));
    expect(mockedGetPlantsByIds).toHaveBeenCalledTimes(1);
    expect(mockedGetPlantsByIds).toHaveBeenCalledWith(
      [LETTUCE_PLANT_ID, TOMATO_PLANT_ID].sort((a, b) => a.localeCompare(b))
    );
  });

  it('lists only active beds ordered by location and name', async () => {
    const { result } = renderLookup();

    await waitFor(() => expect(result.current.status).toBe('success'));
    expect(result.current.beds).toEqual([
      {
        id: REMINDER_OTHER_BED_ID,
        name: 'Bancal Alto',
        locationName: 'Azotea'
      },
      { id: REMINDER_BED_ID, name: 'Bancal Sur', locationName: 'Huerto Norte' }
    ]);
    expect(result.current.bedsById.get(DELETED_BED_ID)).toBeUndefined();
  });

  it('keeps every active crop and groups the living ones by plant and variety', async () => {
    const { result } = renderLookup();

    await waitFor(() => expect(result.current.status).toBe('success'));
    expect(result.current.cropsById.get(REMINDER_CROP_ID)).toEqual({
      id: REMINDER_CROP_ID,
      bedId: REMINDER_BED_ID,
      plantId: TOMATO_PLANT_ID,
      plantName: 'Tomate',
      variety: 'San Marzano',
      sownAt: '2026-10-01',
      enteredAt: '2026-10-01',
      position: { x: 60, y: 40 },
      isLiving: true
    });
    expect(result.current.cropsById.get(HARVESTED_CROP_ID)?.isLiving).toBe(
      false
    );
    expect(result.current.cropsById.get(REMOVED_CROP_ID)).toBeUndefined();
    expect(
      result.current.livingCropGroupsByBed
        .get(REMINDER_BED_ID)
        ?.map((group) => ({
          variety: group.variety,
          ids: group.crops.map((crop) => crop.id)
        }))
    ).toEqual([
      { variety: undefined, ids: [SECOND_TOMATO_CROP_ID] },
      { variety: 'San Marzano', ids: [REMINDER_CROP_ID] }
    ]);
  });

  it('leaves the plant name out when the plant is not in the catalog', async () => {
    const { result } = renderLookup();

    await waitFor(() => expect(result.current.status).toBe('success'));
    const crop = result.current.cropsById.get(HARVESTED_CROP_ID);
    expect(crop).toBeDefined();
    expect(crop?.plantName).toBeUndefined();
  });

  it('reports an error and retries both requests', async () => {
    mockedGetBedList.mockRejectedValueOnce(new Error('offline'));

    const { result } = renderLookup();

    await waitFor(() => expect(result.current.status).toBe('error'));
    act(() => {
      result.current.retry();
    });
    await waitFor(() => expect(result.current.status).toBe('success'));
    expect(mockedGetBedList).toHaveBeenCalledTimes(2);
  });

  it('reports an error when the plant names fail', async () => {
    mockedGetPlantsByIds.mockRejectedValue(new Error('offline'));

    const { result } = renderLookup();

    await waitFor(() => expect(result.current.status).toBe('error'));
  });

  it('is loading until beds and plants arrive', () => {
    const { result } = renderLookup();

    expect(result.current.status).toBe('loading');
  });

  it('does not read plants when there are no crops', async () => {
    mockedGetBedList.mockResolvedValue([
      buildGardenBed({ plantInstances: [] })
    ]);

    const { result } = renderLookup();

    await waitFor(() => expect(result.current.status).toBe('success'));
    expect(mockedGetPlantsByIds).not.toHaveBeenCalled();
  });

  it('invalidates bed crops queries when calling invalidateBedCrops', async () => {
    const { result, queryClient } = renderLookup();
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');

    await waitFor(() => expect(result.current.status).toBe('success'));
    await result.current.invalidateBedCrops();

    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: bedKeys.withCrops(REMINDER_USER_ID)
    });
  });
});
