import { QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useActiveGardenInputs } from '../../../../src/pages/anomalies/hooks/useActiveGardenInputs';
import { getGardenInputList } from '../../../../src/services/gardenInputs.service';
import type { PaginatedResponse } from '../../../../src/types/api';
import type { GardenInputListItem } from '../../../../src/types/GardenInput/GardenInput';
import { createTestQueryClient } from '../../../test-utils/createTestQueryClient';

vi.mock('../../../../src/services/gardenInputs.service', () => ({
  getGardenInputList: vi.fn()
}));

const mockedGetGardenInputList = vi.mocked(getGardenInputList);

function renderUseActiveGardenInputs() {
  const queryClient = createTestQueryClient();
  const rendered = renderHook(() => useActiveGardenInputs(), {
    wrapper: ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    )
  });
  return { queryClient, ...rendered };
}

describe('useActiveGardenInputs', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('queries active garden inputs with limit 100 sorted by name and maps them to options', async () => {
    const inputItem: GardenInputListItem = {
      id: 'input-1',
      slug: 'jabon-potasico',
      name: 'Jabón potásico',
      category: 'defense',
      actions: ['insecticide'],
      status: 'active'
    };
    const response: PaginatedResponse<GardenInputListItem> = {
      data: [inputItem],
      pagination: {
        page: 1,
        limit: 100,
        totalItems: 1,
        totalPages: 1
      }
    };
    mockedGetGardenInputList.mockResolvedValue(response);

    const { result } = renderUseActiveGardenInputs();

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(mockedGetGardenInputList).toHaveBeenCalledWith({
      filters: { status: 'active' },
      pagination: { page: 1, limit: 100 },
      sort: { field: 'name', direction: 'asc' }
    });
    expect(result.current.options).toEqual([
      {
        id: 'input-1',
        slug: 'jabon-potasico',
        name: 'Jabón potásico',
        category: 'defense'
      }
    ]);
    expect(result.current.isError).toBe(false);
  });

  it('returns loading state while querying', () => {
    mockedGetGardenInputList.mockReturnValue(new Promise(() => {}));

    const { result } = renderUseActiveGardenInputs();

    expect(result.current.isLoading).toBe(true);
    expect(result.current.options).toEqual([]);
  });

  it('returns error state and empty options when query fails', async () => {
    mockedGetGardenInputList.mockRejectedValue(new Error('Network error'));

    const { result } = renderUseActiveGardenInputs();

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.isError).toBe(true);
    expect(result.current.options).toEqual([]);
  });
});
