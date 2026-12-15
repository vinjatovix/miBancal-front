import { QueryClientProvider, useMutation } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type React from 'react';
import { describe, expect, it } from 'vitest';

import { useBusyReminderIds } from '../../../../src/pages/reminders/hooks/useBusyReminderIds';
import { reminderMutationKeys } from '../../../../src/shared/reactQuery/reminderKeys';
import { createTestQueryClient } from '../../../test-utils/createTestQueryClient';

function createDeferred<T = void>() {
  let resolve!: (value: T | PromiseLike<T>) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe('useBusyReminderIds', () => {
  it('returns empty set when there are no pending mutations', () => {
    const queryClient = createTestQueryClient();
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );

    const { result } = renderHook(() => useBusyReminderIds(), { wrapper });

    expect(result.current.size).toBe(0);
  });

  it('tracks parallel pending mutation ids and drops them when settled', async () => {
    const queryClient = createTestQueryClient();
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );

    const deferred1 = createDeferred<void>();
    const deferred2 = createDeferred<void>();

    const { result: busyResult } = renderHook(() => useBusyReminderIds(), {
      wrapper
    });

    const { result: mutationResult } = renderHook(
      () =>
        useMutation({
          mutationKey: reminderMutationKeys.all,
          mutationFn: ({ id }: { id: string }) =>
            id === 'rem-1' ? deferred1.promise : deferred2.promise
        }),
      { wrapper }
    );

    act(() => {
      mutationResult.current.mutate({ id: 'rem-1' });
      mutationResult.current.mutate({ id: 'rem-2' });
    });

    await waitFor(() => {
      expect(busyResult.current.has('rem-1')).toBe(true);
      expect(busyResult.current.has('rem-2')).toBe(true);
      expect(busyResult.current.size).toBe(2);
    });

    await act(async () => {
      deferred1.resolve();
    });

    await waitFor(() => {
      expect(busyResult.current.has('rem-1')).toBe(false);
      expect(busyResult.current.has('rem-2')).toBe(true);
      expect(busyResult.current.size).toBe(1);
    });

    await act(async () => {
      deferred2.resolve();
    });

    await waitFor(() => {
      expect(busyResult.current.size).toBe(0);
    });
  });
});
