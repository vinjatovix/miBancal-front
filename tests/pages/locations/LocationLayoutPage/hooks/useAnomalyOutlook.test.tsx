import { QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import type React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useAnomalyOutlook } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useAnomalyOutlook';
import { getAnomalyOutlook } from '../../../../../src/services/locations.service';
import { useAuth } from '../../../../../src/shared/auth/useAuth';
import { ApiError } from '../../../../../src/shared/errors/ApiError';
import { buildAnomalyOutlook } from '../../../../fixtures/locations/buildAnomalyOutlook';
import { createTestQueryClient } from '../../../../test-utils/createTestQueryClient';

vi.mock('../../../../../src/shared/auth/useAuth', () => ({
  useAuth: vi.fn(() => ({ user: { id: 'user-1' } }))
}));

vi.mock('../../../../../src/services/locations.service', () => ({
  getAnomalyOutlook: vi.fn()
}));

const mockedGetAnomalyOutlook = vi.mocked(getAnomalyOutlook);
const mockedUseAuth = vi.mocked(useAuth);

const START = new Date('2026-12-06T10:00:00Z');
const TEN_MINUTES = 10 * 60 * 1000;

function renderOutlook(initialActive: boolean) {
  const queryClient = createTestQueryClient();
  return renderHook(
    ({ active }: { active: boolean }) => useAnomalyOutlook('loc-1', active),
    {
      initialProps: { active: initialActive },
      wrapper: ({ children }: { children: React.ReactNode }) => (
        <QueryClientProvider client={queryClient}>
          {children}
        </QueryClientProvider>
      )
    }
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(START);
  mockedUseAuth.mockReturnValue({
    user: { id: 'user-1' }
  } as ReturnType<typeof useAuth>);
});

afterEach(() => {
  vi.useRealTimers();
});

describe('useAnomalyOutlook', () => {
  it('does not request the outlook while the tab is inactive', () => {
    renderOutlook(false);

    expect(mockedGetAnomalyOutlook).not.toHaveBeenCalled();
  });

  it('requests the outlook once when the tab becomes active and returns it unchanged', async () => {
    const outlook = buildAnomalyOutlook();
    mockedGetAnomalyOutlook.mockResolvedValue(outlook);
    const { result, rerender } = renderOutlook(false);

    rerender({ active: true });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toBe(outlook);
    expect(mockedGetAnomalyOutlook).toHaveBeenCalledTimes(1);
    expect(mockedGetAnomalyOutlook).toHaveBeenCalledWith('loc-1');
  });

  it('exposes the error when the request fails', async () => {
    mockedGetAnomalyOutlook.mockRejectedValue(
      new ApiError('Server error', 500)
    );

    const { result } = renderOutlook(true);

    await waitFor(() => expect(result.current.isError).toBe(true));
  });

  it('does not request the outlook without a session user', () => {
    mockedUseAuth.mockReturnValue({ user: null } as ReturnType<typeof useAuth>);

    renderOutlook(true);

    expect(mockedGetAnomalyOutlook).not.toHaveBeenCalled();
  });

  it('reuses the cached outlook when the tab is reopened within ten minutes', async () => {
    mockedGetAnomalyOutlook.mockResolvedValue(buildAnomalyOutlook());
    const { result, rerender } = renderOutlook(true);
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    rerender({ active: false });
    vi.setSystemTime(START.getTime() + TEN_MINUTES - 1000);
    rerender({ active: true });

    expect(result.current.isFetching).toBe(false);
    expect(mockedGetAnomalyOutlook).toHaveBeenCalledTimes(1);
  });

  it('keeps the previous outlook and refetches once after ten minutes', async () => {
    const first = buildAnomalyOutlook();
    const second = buildAnomalyOutlook({ asOf: '2026-12-07' });
    mockedGetAnomalyOutlook
      .mockResolvedValueOnce(first)
      .mockResolvedValueOnce(second);
    const { result, rerender } = renderOutlook(true);
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    rerender({ active: false });
    vi.setSystemTime(START.getTime() + TEN_MINUTES + 1000);
    rerender({ active: true });

    expect(result.current.data).toBe(first);
    expect(result.current.isPending).toBe(false);
    await waitFor(() => expect(result.current.data).toEqual(second));
    expect(mockedGetAnomalyOutlook).toHaveBeenCalledTimes(2);
  });
});
