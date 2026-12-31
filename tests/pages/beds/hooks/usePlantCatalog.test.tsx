import type { ReactNode } from 'react';

import { QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { expect, it, vi } from 'vitest';

import { usePlantCatalog } from '../../../../src/pages/beds/hooks/usePlantCatalog';
import { getPlantList } from '../../../../src/services/plants.service';
import { rememberLikesTotal } from '../../../../src/shared/reactQuery/plantLikesTotal';
import { buildPlant } from '../../../fixtures/plants/buildPlant';
import { listPlantsResponse } from '../../../fixtures/plants/listPlants';
import { createTestQueryClient } from '../../../test-utils/createTestQueryClient';

vi.mock('../../../../src/services/plants.service', () => ({
  getPlantList: vi.fn()
}));

it('stores the total of likes accepted a moment ago, because the catalogue reads the same list', async () => {
  const plant = buildPlant({ likesCount: 5 });
  vi.mocked(getPlantList).mockResolvedValue({
    ...listPlantsResponse,
    data: [plant]
  });
  const queryClient = createTestQueryClient();
  rememberLikesTotal(queryClient, plant.id, { previous: 5, next: 6 });

  const { result } = renderHook(() => usePlantCatalog(''), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    )
  });

  await waitFor(() => expect(result.current.isSuccess).toBe(true));
  expect(result.current.data?.data).toEqual([{ ...plant, likesCount: 6 }]);
});
