import { QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';

import { useAnomalyCatalog } from '../../../src/shared/hooks/useAnomalyCatalog';
import { getAnomalyCatalogSummaries } from '../../../src/services/anomalies.service';
import { AuthProvider } from '../../../src/shared/auth/AuthContext';
import { clearStoredToken } from '../../../src/shared/auth/session';
import { anomalyKeys } from '../../../src/shared/reactQuery/anomalyKeys';
import { buildAnomalySummary } from '../../fixtures/anomalies/buildAnomalySummary';
import { createTestQueryClient } from '../../test-utils/createTestQueryClient';

vi.mock('../../../src/services/anomalies.service', () => ({
  getAnomalyCatalogSummaries: vi.fn()
}));

const mockedGetCatalog = vi.mocked(getAnomalyCatalogSummaries);

function wrapperFor(queryClient = createTestQueryClient()) {
  return {
    queryClient,
    wrapper: ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={queryClient}>
        <AuthProvider>{children}</AuthProvider>
      </QueryClientProvider>
    )
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  sessionStorage.clear();
  clearStoredToken();
});

describe('useAnomalyCatalog', () => {
  it('caches the catalog under the role scoped key', async () => {
    const catalog = [buildAnomalySummary()];
    mockedGetCatalog.mockResolvedValue(catalog);
    const { queryClient, wrapper } = wrapperFor();

    const { result } = renderHook(() => useAnomalyCatalog(), { wrapper });

    await waitFor(() => expect(result.current.data).toBe(catalog));
    expect(queryClient.getQueryData(anomalyKeys.catalog('public'))).toBe(
      catalog
    );
  });

  it('reuses the cached catalog when mounted twice with the same client', async () => {
    mockedGetCatalog.mockResolvedValue([buildAnomalySummary()]);
    const { wrapper } = wrapperFor();

    const first = renderHook(() => useAnomalyCatalog(), { wrapper });
    await waitFor(() => expect(first.result.current.isSuccess).toBe(true));
    const second = renderHook(() => useAnomalyCatalog(), { wrapper });

    expect(second.result.current.isSuccess).toBe(true);
    expect(mockedGetCatalog).toHaveBeenCalledTimes(1);
  });

  it('exposes the service error', async () => {
    const error = new Error('boom');
    mockedGetCatalog.mockRejectedValue(error);
    const { wrapper } = wrapperFor();

    const { result } = renderHook(() => useAnomalyCatalog(), { wrapper });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error).toBe(error);
  });

  it('asks for nothing while it is not enabled', () => {
    const { wrapper } = wrapperFor();

    const { result } = renderHook(() => useAnomalyCatalog(false), {
      wrapper
    });

    expect(result.current.fetchStatus).toBe('idle');
    expect(mockedGetCatalog).not.toHaveBeenCalled();
  });
});
