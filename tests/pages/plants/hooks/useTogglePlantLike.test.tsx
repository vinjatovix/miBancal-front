import type { ReactNode } from 'react';

import { act, renderHook, waitFor } from '@testing-library/react';
import {
  QueryClientProvider,
  skipToken,
  useQuery,
  type QueryClient
} from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { t } from '../../../../src/i18n/core/t';
import { useTogglePlantLike } from '../../../../src/pages/plants/hooks/useTogglePlantLike';
import {
  likePlant,
  unlikePlant
} from '../../../../src/services/plantLikes.service';
import { plantKeys } from '../../../../src/shared/reactQuery/plantKeys';
import { withRecentLikesTotal } from '../../../../src/shared/reactQuery/plantLikesTotal';
import { toastStore } from '../../../../src/shared/toast/toastStore';
import type { PaginatedResponse } from '../../../../src/types/api';
import type {
  CheckPlantLikeResponse,
  PlantLikeItem
} from '../../../../src/types/Plants/PlantLike';
import type { Plant, PlantListItem } from '../../../../src/types/Plants/Plant';
import { buildPlant } from '../../../fixtures/plants/buildPlant';
import { listPlantsResponse } from '../../../fixtures/plants/listPlants';
import { createDeferred } from '../../../test-utils/createDeferred';
import { createTestQueryClient } from '../../../test-utils/createTestQueryClient';

vi.mock('../../../../src/services/plantLikes.service', () => ({
  likePlant: vi.fn(),
  unlikePlant: vi.fn()
}));

const PLANT_ID = 'p-1';
const USER_ID = 'u-1';
const LIKE: PlantLikeItem = {
  plantId: PLANT_ID,
  likedAt: '2026-12-31T10:00:00.000Z'
};
const DETAIL_KEY = plantKeys.detail('zinnia', 'public');
const LIST_KEY = plantKeys.list(
  {
    filters: {},
    pagination: { page: 1, limit: 25 },
    sort: { field: 'name', direction: 'asc' }
  },
  'public'
);
const LIKE_STATE_KEY = plantKeys.likeState(PLANT_ID, USER_ID);

interface Scenario {
  readonly likesCount: number;
  readonly liked?: boolean;
}

function useLikeOfStoredPlant() {
  const { data } = useQuery<Plant>({
    queryKey: DETAIL_KEY,
    queryFn: skipToken,
    staleTime: Infinity
  });
  return useTogglePlantLike({
    plantId: PLANT_ID,
    userId: USER_ID,
    likesCount: data?.likesCount ?? 0
  });
}

function renderToggle({ likesCount, liked }: Scenario) {
  const queryClient = createTestQueryClient();
  const plant = buildPlant({ id: PLANT_ID, slug: 'zinnia', likesCount });
  queryClient.setQueryData(DETAIL_KEY, plant);
  queryClient.setQueryData(LIST_KEY, { ...listPlantsResponse, data: [plant] });
  if (liked !== undefined) {
    queryClient.setQueryData(LIKE_STATE_KEY, { liked });
  }
  const { result, unmount } = renderHook(useLikeOfStoredPlant, {
    wrapper: ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    )
  });
  return { queryClient, result, unmount };
}

function totalInDetail(queryClient: QueryClient) {
  return queryClient.getQueryData<Plant>(DETAIL_KEY)?.likesCount;
}

function totalInList(queryClient: QueryClient) {
  return queryClient.getQueryData<PaginatedResponse<PlantListItem>>(LIST_KEY)
    ?.data[0].likesCount;
}

function likeState(queryClient: QueryClient) {
  return queryClient.getQueryData<CheckPlantLikeResponse>(LIKE_STATE_KEY)
    ?.liked;
}

describe('useTogglePlantLike', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    toastStore.clearToasts();
    vi.mocked(likePlant).mockResolvedValue(LIKE);
    vi.mocked(unlikePlant).mockResolvedValue(undefined);
  });

  it.each([
    ['adds one when liking', 5, true, 6, likePlant, unlikePlant],
    ['takes one away when unliking', 5, false, 4, unlikePlant, likePlant],
    ['never goes below zero', 0, false, 0, unlikePlant, likePlant]
  ])(
    '%s on a plant opened by slug',
    async (_title, likesCount, liked, expected, called, notCalled) => {
      const { queryClient, result } = renderToggle({
        likesCount,
        liked: !liked
      });

      act(() => result.current.mutate(liked));

      await waitFor(() => expect(result.current.isSuccess).toBe(true));
      expect(called).toHaveBeenCalledWith(PLANT_ID);
      expect(notCalled).not.toHaveBeenCalled();
      expect(totalInDetail(queryClient)).toBe(expected);
      expect(totalInList(queryClient)).toBe(expected);
      expect(likeState(queryClient)).toBe(liked);
    }
  );

  it('returns to the first total after liking and unliking', async () => {
    const { queryClient, result } = renderToggle({
      likesCount: 5,
      liked: false
    });

    await act(() => result.current.mutateAsync(true));
    await waitFor(() => expect(totalInDetail(queryClient)).toBe(6));
    await act(() => result.current.mutateAsync(false));

    expect(totalInDetail(queryClient)).toBe(5);
    expect(totalInList(queryClient)).toBe(5);
  });

  it('does not ask for a new read of the plant once accepted', async () => {
    const { queryClient, result } = renderToggle({
      likesCount: 5,
      liked: false
    });

    act(() => result.current.mutate(true));

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(queryClient.getQueryState(DETAIL_KEY)?.isInvalidated).toBe(false);
    expect(queryClient.getQueryState(LIST_KEY)?.isInvalidated).toBe(false);
  });

  it('restores the total and the thumb when the API refuses', async () => {
    vi.mocked(likePlant).mockRejectedValue(new Error('refused'));
    const { queryClient, result } = renderToggle({
      likesCount: 5,
      liked: false
    });

    act(() => result.current.mutate(true));

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(totalInDetail(queryClient)).toBe(5);
    expect(totalInList(queryClient)).toBe(5);
    expect(likeState(queryClient)).toBe(false);
  });

  it('remembers the accepted total for the reads that come later', async () => {
    const { queryClient, result } = renderToggle({
      likesCount: 5,
      liked: false
    });

    await act(() => result.current.mutateAsync(true));

    const readLater = withRecentLikesTotal(
      queryClient,
      buildPlant({ id: PLANT_ID, likesCount: 5 })
    );
    expect(readLater.likesCount).toBe(6);
  });

  it('corrects what was read while the like was on its way', async () => {
    const accepted = createDeferred<PlantLikeItem>();
    vi.mocked(likePlant).mockReturnValue(accepted.promise);
    const { queryClient, result } = renderToggle({
      likesCount: 5,
      liked: false
    });
    act(() => result.current.mutate(true));
    await waitFor(() => expect(likePlant).toHaveBeenCalledTimes(1));
    act(() => {
      queryClient.setQueryData(LIST_KEY, {
        ...listPlantsResponse,
        data: [buildPlant({ id: PLANT_ID, likesCount: 5 })]
      });
      queryClient.setQueryData(LIKE_STATE_KEY, { liked: false });
    });

    accepted.resolve(LIKE);

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(totalInList(queryClient)).toBe(6);
    expect(likeState(queryClient)).toBe(true);
  });

  it('lets a reread that was already running finish', async () => {
    const read = createDeferred<PaginatedResponse<PlantListItem>>();
    const { queryClient, result } = renderToggle({
      likesCount: 5,
      liked: false
    });
    const reread = queryClient.query({
      queryKey: LIST_KEY,
      queryFn: () => read.promise
    });

    await act(() => result.current.mutateAsync(true));
    read.resolve({ ...listPlantsResponse, data: [] });

    await expect(reread).resolves.toMatchObject({ data: [] });
  });

  it('warns about a refused like after leaving the plant', async () => {
    const answer = createDeferred<PlantLikeItem>();
    vi.mocked(likePlant).mockReturnValue(answer.promise);
    const { queryClient, result, unmount } = renderToggle({
      likesCount: 5,
      liked: false
    });
    act(() => result.current.mutate(true));
    await waitFor(() => expect(totalInList(queryClient)).toBe(6));

    unmount();
    answer.reject(new Error('refused'));

    await waitFor(() =>
      expect(toastStore.getSnapshot().map((toast) => toast.message)).toEqual([
        t('plantLikeButton.error')
      ])
    );
    expect(totalInList(queryClient)).toBe(5);
  });

  it('sends the like and keeps the total when the previous state is unknown', async () => {
    const { queryClient, result } = renderToggle({ likesCount: 5 });

    act(() => result.current.mutate(true));

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(likePlant).toHaveBeenCalledWith(PLANT_ID);
    expect(totalInDetail(queryClient)).toBe(5);
    expect(likeState(queryClient)).toBe(true);
    expect(
      queryClient.getQueryData(plantKeys.likesTotal(PLANT_ID))
    ).toBeUndefined();
  });

  it('forgets the thumb when the API refuses and the previous state is unknown', async () => {
    vi.mocked(likePlant).mockRejectedValue(new Error('refused'));
    const { queryClient, result } = renderToggle({ likesCount: 5 });

    act(() => result.current.mutate(true));

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(totalInDetail(queryClient)).toBe(5);
    expect(likeState(queryClient)).toBeUndefined();
  });
});
