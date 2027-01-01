import {
  onlineManager,
  QueryClientProvider,
  useQuery,
  type QueryClient
} from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  LAYOUT_RELOADS,
  onLayoutRefreshed,
  waitForLayoutReload,
  type LayoutReload
} from '../../../../../src/pages/locations/LocationLayoutPage/hooks/layoutReload';
import type { LocationLayoutWithMeta } from '../../../../../src/services/locations.service';
import { locationKeys } from '../../../../../src/shared/reactQuery/locationKeys';
import { buildLocationLayout } from '../../../../fixtures/locations/buildLocationLayout';
import { createDeferred } from '../../../../test-utils/createDeferred';
import { createTestQueryClient } from '../../../../test-utils/createTestQueryClient';

const LOCATION_ID = 'loc-1';
const LAYOUT_KEY = locationKeys.layout(LOCATION_ID);
const AGREED_LIMIT_MS = 15_000;
const OTHER_KEY = ['other-list'];

function planWithTag(etag: string): LocationLayoutWithMeta {
  return { layout: buildLocationLayout(), etag };
}

const OLD_PLAN = planWithTag('"1"');
const NEW_PLAN = planWithTag('"2"');

function openPlan() {
  const queryClient = createTestQueryClient();
  const readPlan = vi.fn<() => Promise<LocationLayoutWithMeta>>();
  queryClient.setQueryData(LAYOUT_KEY, OLD_PLAN);
  const view = renderHook(
    () =>
      useQuery({ queryKey: LAYOUT_KEY, queryFn: readPlan, staleTime: Infinity })
        .data?.etag,
    {
      wrapper: ({ children }: { readonly children: ReactNode }) => (
        <QueryClientProvider client={queryClient}>
          {children}
        </QueryClientProvider>
      )
    }
  );
  return { ...view, queryClient, readPlan };
}

function invalidatePlan(queryClient: QueryClient): () => Promise<void> {
  return () => queryClient.invalidateQueries({ queryKey: LAYOUT_KEY });
}

function trackReload(
  queryClient: QueryClient,
  startReload: () => Promise<unknown> = invalidatePlan(queryClient)
) {
  const onSettled = vi.fn<(outcome: LayoutReload) => void>();
  void waitForLayoutReload(queryClient, LOCATION_ID, startReload).then(
    onSettled
  );
  return onSettled;
}

async function advance(ms: number): Promise<void> {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
}

const ONE_TURN_MS = 1;

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  onlineManager.setOnline(true);
  vi.useRealTimers();
});

describe('waitForLayoutReload', () => {
  it.each([
    ['new data', NEW_PLAN],
    ['the same data', OLD_PLAN]
  ])('is refreshed by a read with %s', async (_name, plan) => {
    const { queryClient, readPlan } = openPlan();
    readPlan.mockResolvedValue(plan);

    const onSettled = trackReload(queryClient);
    await advance(ONE_TURN_MS);

    expect(onSettled).toHaveBeenCalledWith(LAYOUT_RELOADS.refreshed);
  });

  it('shows the new plan by the time it is refreshed', async () => {
    const { queryClient, readPlan, result } = openPlan();
    readPlan.mockResolvedValue(NEW_PLAN);
    let shown: string | undefined;

    void waitForLayoutReload(
      queryClient,
      LOCATION_ID,
      invalidatePlan(queryClient)
    ).then(() => {
      shown = result.current;
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(ONE_TURN_MS);
    });

    expect(shown).toBe(NEW_PLAN.etag);
  });

  it('does not count data written by hand', async () => {
    const { queryClient, readPlan } = openPlan();
    readPlan.mockReturnValue(createDeferred<LocationLayoutWithMeta>().promise);
    const onSettled = trackReload(queryClient);

    queryClient.setQueryData(LAYOUT_KEY, NEW_PLAN);
    await advance(ONE_TURN_MS);

    expect(onSettled).not.toHaveBeenCalled();
  });

  it('is missing after a failed read', async () => {
    const { queryClient, readPlan } = openPlan();
    readPlan.mockRejectedValue(new TypeError('Failed to fetch'));

    const onSettled = trackReload(queryClient);
    await advance(ONE_TURN_MS);

    expect(onSettled).toHaveBeenCalledWith(LAYOUT_RELOADS.missing);
  });

  it('is missing when the reload cannot start', async () => {
    const { queryClient } = openPlan();

    const onSettled = trackReload(queryClient, () =>
      Promise.reject(new Error('Broken cache'))
    );
    await advance(ONE_TURN_MS);

    expect(onSettled).toHaveBeenCalledWith(LAYOUT_RELOADS.missing);
  });

  it('is missing at the time limit without a connection', async () => {
    const { queryClient, readPlan } = openPlan();
    readPlan.mockResolvedValue(NEW_PLAN);
    onlineManager.setOnline(false);
    const onSettled = trackReload(queryClient);

    await advance(AGREED_LIMIT_MS - ONE_TURN_MS);
    expect(onSettled).not.toHaveBeenCalled();
    await advance(ONE_TURN_MS * 2);

    expect(onSettled).toHaveBeenCalledWith(LAYOUT_RELOADS.missing);
  });

  it('does not wait for the other lists', async () => {
    const { queryClient, readPlan } = openPlan();
    readPlan.mockResolvedValue(NEW_PLAN);

    const onSettled = trackReload(queryClient, () =>
      Promise.all([
        invalidatePlan(queryClient)(),
        createDeferred<undefined>().promise
      ])
    );
    await queryClient.query({ queryKey: OTHER_KEY, queryFn: () => [] });
    await advance(ONE_TURN_MS);

    expect(onSettled).toHaveBeenCalledWith(LAYOUT_RELOADS.refreshed);
  });

  it('does not count the read of another list', async () => {
    const { queryClient, readPlan } = openPlan();
    readPlan.mockReturnValue(createDeferred<LocationLayoutWithMeta>().promise);
    const onSettled = trackReload(queryClient);

    await queryClient.query({ queryKey: OTHER_KEY, queryFn: () => [] });
    await advance(ONE_TURN_MS);

    expect(onSettled).not.toHaveBeenCalled();
  });

  it('is refreshed at once when nobody looks at the plan', async () => {
    const { queryClient, unmount } = openPlan();
    unmount();

    const onSettled = trackReload(queryClient);
    await advance(ONE_TURN_MS);

    expect(onSettled).toHaveBeenCalledWith(LAYOUT_RELOADS.refreshed);
  });

  it('is refreshed when the person leaves during the wait', async () => {
    const { queryClient, readPlan, unmount } = openPlan();
    readPlan.mockReturnValue(createDeferred<LocationLayoutWithMeta>().promise);
    const onSettled = trackReload(queryClient);

    unmount();
    await advance(ONE_TURN_MS);

    expect(onSettled).toHaveBeenCalledWith(LAYOUT_RELOADS.refreshed);
  });

  it('does not count a read that started before', async () => {
    const { queryClient, readPlan } = openPlan();
    const olderRead = createDeferred<LocationLayoutWithMeta>();
    readPlan.mockReturnValueOnce(olderRead.promise);
    readPlan.mockReturnValueOnce(
      createDeferred<LocationLayoutWithMeta>().promise
    );
    void queryClient.refetchQueries({ queryKey: LAYOUT_KEY });
    const onSettled = trackReload(queryClient);

    olderRead.resolve(NEW_PLAN);
    await advance(ONE_TURN_MS);

    expect(readPlan).toHaveBeenCalledTimes(2);
    expect(onSettled).not.toHaveBeenCalled();
  });

  it('leaves no timer once it settles', async () => {
    const { queryClient, readPlan } = openPlan();
    readPlan.mockResolvedValue(NEW_PLAN);
    const setLimit = vi.spyOn(globalThis, 'setTimeout');
    const clearLimit = vi.spyOn(globalThis, 'clearTimeout');

    trackReload(queryClient);
    const limitCall = setLimit.mock.calls.findIndex(
      ([, delay]) => delay === AGREED_LIMIT_MS
    );
    await advance(ONE_TURN_MS);

    expect(clearLimit).toHaveBeenCalledWith(
      setLimit.mock.results[limitCall]?.value
    );
  });
});

describe('onLayoutRefreshed', () => {
  it('reports each read until it is cancelled', async () => {
    const { queryClient, readPlan } = openPlan();
    readPlan.mockResolvedValue(OLD_PLAN);
    const onRefreshed = vi.fn();
    const cancel = onLayoutRefreshed(queryClient, LOCATION_ID, onRefreshed);

    queryClient.setQueryData(LAYOUT_KEY, NEW_PLAN);
    expect(onRefreshed).not.toHaveBeenCalled();
    await act(() => queryClient.refetchQueries({ queryKey: LAYOUT_KEY }));
    expect(onRefreshed).toHaveBeenCalledOnce();

    cancel();
    await act(() => queryClient.refetchQueries({ queryKey: LAYOUT_KEY }));
    expect(onRefreshed).toHaveBeenCalledOnce();
  });
});
