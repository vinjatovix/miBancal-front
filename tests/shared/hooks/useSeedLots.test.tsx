import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  getAllSeedLotsByPlant,
  getSeedLot,
  getSeedLotPage
} from '../../../src/services/seedLots.service';
import { AuthProvider } from '../../../src/shared/auth/AuthContext';
import {
  clearStoredToken,
  setStoredToken
} from '../../../src/shared/auth/session';
import {
  usePlantSeedLots,
  useSeedLot,
  useSeedLotPage
} from '../../../src/shared/hooks/useSeedLots';
import { VALID_TEST_TOKEN } from '../../fixtures/auth/authFixtures';
import { buildSeedLot } from '../../fixtures/seedLots/buildSeedLot';
import { buildSeedLotPage } from '../../fixtures/seedLots/buildSeedLotPage';
import { createTestQueryClient } from '../../test-utils/createTestQueryClient';

vi.mock('../../../src/services/seedLots.service', () => ({
  getSeedLotPage: vi.fn(),
  getAllSeedLotsByPlant: vi.fn(),
  getSeedLot: vi.fn()
}));

const mockedGetSeedLotPage = vi.mocked(getSeedLotPage);
const mockedGetAllSeedLotsByPlant = vi.mocked(getAllSeedLotsByPlant);
const mockedGetSeedLot = vi.mocked(getSeedLot);
const PLANT_ID = '5f0c3a8e-1b2d-4e6f-8a9b-0c1d2e3f4a5b';

function createWrapper(queryClient: QueryClient) {
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>
        <AuthProvider>{children}</AuthProvider>
      </QueryClientProvider>
    );
  };
}

function renderUseSeedLotPage(
  page: number,
  plantId?: string,
  queryClient = createTestQueryClient()
) {
  return renderHook(() => useSeedLotPage(page, plantId), {
    wrapper: createWrapper(queryClient)
  });
}

describe('useSeedLotPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    clearStoredToken();
    setStoredToken(VALID_TEST_TOKEN);
  });

  it('exposes loading state while the request is pending', () => {
    mockedGetSeedLotPage.mockImplementation(() => new Promise(() => {}));

    const { result } = renderUseSeedLotPage(1);

    expect(result.current.isLoading).toBe(true);
    expect(result.current.data).toBeUndefined();
    expect(result.current.error).toBeNull();
  });

  it('loads and returns the seed lot page successfully', async () => {
    const pageData = buildSeedLotPage([buildSeedLot()]);
    mockedGetSeedLotPage.mockResolvedValue(pageData);

    const { result } = renderUseSeedLotPage(1);

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual(pageData);
    expect(mockedGetSeedLotPage).toHaveBeenCalledWith({
      page: 1,
      limit: 20,
      plantId: undefined
    });
  });

  it('passes plantId filter when provided', async () => {
    const pageData = buildSeedLotPage([buildSeedLot({ plantId: PLANT_ID })]);
    mockedGetSeedLotPage.mockResolvedValue(pageData);

    const { result } = renderUseSeedLotPage(2, PLANT_ID);

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(mockedGetSeedLotPage).toHaveBeenCalledWith({
      page: 2,
      limit: 20,
      plantId: PLANT_ID
    });
  });

  it('exposes error state when the request fails', async () => {
    mockedGetSeedLotPage.mockRejectedValue(new Error('Network error'));

    const { result } = renderUseSeedLotPage(1);

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error).toBeInstanceOf(Error);
  });
});

describe('usePlantSeedLots', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    clearStoredToken();
    setStoredToken(VALID_TEST_TOKEN);
  });

  it('does not trigger a request when plantId is missing', () => {
    const { result } = renderHook(() => usePlantSeedLots(), {
      wrapper: createWrapper(createTestQueryClient())
    });

    expect(result.current.isLoading).toBe(false);
    expect(mockedGetAllSeedLotsByPlant).not.toHaveBeenCalled();
  });

  it('exposes loading state while the request is pending', () => {
    mockedGetAllSeedLotsByPlant.mockImplementation(() => new Promise(() => {}));

    const { result } = renderHook(() => usePlantSeedLots(PLANT_ID), {
      wrapper: createWrapper(createTestQueryClient())
    });

    expect(result.current.isLoading).toBe(true);
    expect(result.current.data).toBeUndefined();
  });

  it('loads and returns the seed lots for the plant successfully', async () => {
    const lots = [buildSeedLot({ plantId: PLANT_ID })];
    mockedGetAllSeedLotsByPlant.mockResolvedValue(lots);

    const { result } = renderHook(() => usePlantSeedLots(PLANT_ID), {
      wrapper: createWrapper(createTestQueryClient())
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual(lots);
    expect(mockedGetAllSeedLotsByPlant).toHaveBeenCalledWith(
      PLANT_ID,
      undefined
    );
  });

  it('keeps the seed lots of a shared location apart from the own ones', async () => {
    const own = [buildSeedLot({ id: 'own', plantId: PLANT_ID })];
    const shared = [buildSeedLot({ id: 'shared', plantId: PLANT_ID })];
    mockedGetAllSeedLotsByPlant.mockImplementation(
      async (_plantId, locationId) => (locationId ? shared : own)
    );
    const wrapper = createWrapper(createTestQueryClient());

    const { result } = renderHook(
      () => [usePlantSeedLots(PLANT_ID), usePlantSeedLots(PLANT_ID, 'loc-1')],
      { wrapper }
    );

    await waitFor(() =>
      expect(result.current.map(({ data }) => data)).toEqual([own, shared])
    );
    expect(mockedGetAllSeedLotsByPlant).toHaveBeenCalledWith(PLANT_ID, 'loc-1');
  });

  it('exposes error state when the request fails', async () => {
    mockedGetAllSeedLotsByPlant.mockRejectedValue(new Error('Network error'));

    const { result } = renderHook(() => usePlantSeedLots(PLANT_ID), {
      wrapper: createWrapper(createTestQueryClient())
    });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error).toBeInstanceOf(Error);
  });
});

describe('useSeedLot', () => {
  const LOT_ID = '11111111-1111-4111-8111-111111111111';

  beforeEach(() => {
    vi.clearAllMocks();
    clearStoredToken();
    setStoredToken(VALID_TEST_TOKEN);
  });

  it('does not trigger a request when id is missing', () => {
    const { result } = renderHook(() => useSeedLot(), {
      wrapper: createWrapper(createTestQueryClient())
    });

    expect(result.current.isLoading).toBe(false);
    expect(mockedGetSeedLot).not.toHaveBeenCalled();
  });

  it('exposes loading state while the request is pending', () => {
    mockedGetSeedLot.mockImplementation(() => new Promise(() => {}));

    const { result } = renderHook(() => useSeedLot(LOT_ID), {
      wrapper: createWrapper(createTestQueryClient())
    });

    expect(result.current.isLoading).toBe(true);
    expect(result.current.data).toBeUndefined();
  });

  it('loads and returns the seed lot successfully', async () => {
    const lot = buildSeedLot({ id: LOT_ID });
    mockedGetSeedLot.mockResolvedValue(lot);

    const { result } = renderHook(() => useSeedLot(LOT_ID), {
      wrapper: createWrapper(createTestQueryClient())
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual(lot);
    expect(mockedGetSeedLot).toHaveBeenCalledWith(LOT_ID);
  });

  it('exposes error state when the request fails', async () => {
    mockedGetSeedLot.mockRejectedValue(new Error('Not found'));

    const { result } = renderHook(() => useSeedLot(LOT_ID), {
      wrapper: createWrapper(createTestQueryClient())
    });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error).toBeInstanceOf(Error);
  });
});
