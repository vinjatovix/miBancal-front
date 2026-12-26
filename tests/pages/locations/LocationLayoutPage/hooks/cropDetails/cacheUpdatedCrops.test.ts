import { QueryClient } from '@tanstack/react-query';
import { describe, expect, it } from 'vitest';

import { cacheUpdatedCrops } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/cropDetails/cacheUpdatedCrops';
import { plantInstanceKeys } from '../../../../../../src/shared/reactQuery/plantInstanceKeys';
import { omitKeys } from '../../../../../fixtures/omitKeys';
import { buildPlantInstance } from '../../../../../fixtures/plantInstances/buildPlantInstance';

const USER_ID = 'user-1';
const BED_KEY = plantInstanceKeys.byBeds(USER_ID, ['bed-1']);

describe('cacheUpdatedCrops', () => {
  it('replaces the whole saved crop, so an erased text does not come back', () => {
    const queryClient = new QueryClient();
    const saved = omitKeys(
      buildPlantInstance({ id: 'a', bedId: 'bed-1', version: 1 }),
      ['notes']
    );
    const other = buildPlantInstance({ id: 'b', bedId: 'bed-1', version: 1 });
    queryClient.setQueryData(BED_KEY, {
      data: [{ ...saved, notes: 'Con tutor' }, other]
    });

    cacheUpdatedCrops(queryClient, USER_ID, [{ ...saved, version: 2 }]);

    expect(queryClient.getQueryData(BED_KEY)).toStrictEqual({
      data: [{ ...saved, version: 2 }, other]
    });
  });

  it('does not create a partial list for a bed that was not loaded', () => {
    const queryClient = new QueryClient();

    cacheUpdatedCrops(queryClient, USER_ID, [
      buildPlantInstance({ id: 'a', bedId: 'bed-1' })
    ]);

    expect(queryClient.getQueryData(BED_KEY)).toBeUndefined();
  });
});
