import { QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useAnomaliesForGardenInput } from '../../../../src/pages/gardenInputs/hooks/useAnomaliesForGardenInput';
import { getAnomalyList } from '../../../../src/services/anomalies.service';
import { AuthProvider } from '../../../../src/shared/auth/AuthContext';
import { clearStoredToken } from '../../../../src/shared/auth/session';
import type { PaginatedResponse } from '../../../../src/types/api';
import type { AnomalyListItem } from '../../../../src/types/Anomaly/Anomaly';
import { buildAnomalyListItem } from '../../../fixtures/anomalies/buildAnomaly';
import { createTestQueryClient } from '../../../test-utils/createTestQueryClient';

vi.mock('../../../../src/services/anomalies.service', () => ({
  getAnomalyList: vi.fn()
}));

const mockedGetAnomalyList = vi.mocked(getAnomalyList);

function renderUseAnomaliesForGardenInput(slug?: string) {
  const queryClient = createTestQueryClient();
  const rendered = renderHook(() => useAnomaliesForGardenInput(slug), {
    wrapper: ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={queryClient}>
        <AuthProvider>{children}</AuthProvider>
      </QueryClientProvider>
    )
  });
  return { queryClient, ...rendered };
}

describe('useAnomaliesForGardenInput', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sessionStorage.clear();
    clearStoredToken();
  });

  it('queries anomalies filtered by remedy with sparse fields and sorted by name', async () => {
    const anomaly = buildAnomalyListItem({
      slug: 'oidio',
      name: 'Oídio',
      category: 'disease'
    });
    const paginatedResponse: PaginatedResponse<AnomalyListItem> = {
      data: [anomaly],
      pagination: {
        page: 1,
        limit: 100,
        totalItems: 1,
        totalPages: 1
      }
    };
    mockedGetAnomalyList.mockResolvedValue(paginatedResponse);

    const { result } = renderUseAnomaliesForGardenInput('caldo-bordeles');

    await waitFor(() => expect(result.current.data).toEqual(paginatedResponse));
    expect(mockedGetAnomalyList).toHaveBeenCalledWith({
      filters: { remedy: 'caldo-bordeles' },
      pagination: { page: 1, limit: 100 },
      sort: { field: 'name', direction: 'asc' },
      fields: ['id', 'slug', 'name', 'category']
    });
  });

  it('skips query when input slug is undefined', () => {
    renderUseAnomaliesForGardenInput(undefined);

    expect(mockedGetAnomalyList).not.toHaveBeenCalled();
  });

  it('returns loading state while querying', () => {
    mockedGetAnomalyList.mockReturnValue(new Promise(() => {}));

    const { result } = renderUseAnomaliesForGardenInput('caldo-bordeles');

    expect(result.current.isLoading).toBe(true);
    expect(result.current.data).toBeUndefined();
  });

  it('reports error state when getAnomalyList fails', async () => {
    mockedGetAnomalyList.mockRejectedValue(new Error('Network failure'));

    const { result } = renderUseAnomaliesForGardenInput('caldo-bordeles');

    await waitFor(() => expect(result.current.isError).toBe(true));
  });
});
