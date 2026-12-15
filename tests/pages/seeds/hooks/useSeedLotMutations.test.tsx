import { QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useSeedLotMutations } from '../../../../src/pages/seeds/hooks/useSeedLotMutations';
import {
  createSeedLot,
  deleteSeedLot,
  updateSeedLot
} from '../../../../src/services/seedLots.service';
import { AuthProvider } from '../../../../src/shared/auth/AuthContext';
import {
  clearStoredToken,
  setStoredToken
} from '../../../../src/shared/auth/session';
import { ApiError } from '../../../../src/shared/errors/ApiError';
import { PreconditionFailedError } from '../../../../src/shared/errors/PreconditionFailedError';
import { seedLotKeys } from '../../../../src/shared/reactQuery/seedLotKeys';
import type {
  CreateSeedLot,
  UpdateSeedLot
} from '../../../../src/types/SeedLot/SeedLot';
import { VALID_TEST_TOKEN } from '../../../fixtures/auth/authFixtures';
import {
  buildSeedLot,
  SEED_LOT_ID,
  SEED_LOT_PLANT_ID
} from '../../../fixtures/seedLots/buildSeedLot';
import { createTestQueryClient } from '../../../test-utils/createTestQueryClient';

vi.mock('../../../../src/services/seedLots.service', () => ({
  createSeedLot: vi.fn(),
  updateSeedLot: vi.fn(),
  deleteSeedLot: vi.fn()
}));

const mockedCreate = vi.mocked(createSeedLot);
const mockedUpdate = vi.mocked(updateSeedLot);
const mockedDelete = vi.mocked(deleteSeedLot);

const USER_ID = '00000000-0000-4000-8000-000000000001';

function setUp() {
  const queryClient = createTestQueryClient();
  const invalidate = vi.spyOn(queryClient, 'invalidateQueries');

  function Wrapper({ children }: { readonly children: React.ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>
        <AuthProvider>{children}</AuthProvider>
      </QueryClientProvider>
    );
  }

  const hook = renderHook(() => useSeedLotMutations(), { wrapper: Wrapper });

  return { queryClient, invalidate, hook };
}

describe('useSeedLotMutations create', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    clearStoredToken();
    setStoredToken(VALID_TEST_TOKEN);
  });

  it('calls createSeedLot and invalidates seedLotKeys.all', async () => {
    const input: CreateSeedLot = {
      id: SEED_LOT_ID,
      plantId: SEED_LOT_PLANT_ID,
      origin: 'purchased',
      variety: 'Maravilla'
    };
    const created = buildSeedLot(input);
    mockedCreate.mockResolvedValue(created);
    const { hook, invalidate } = setUp();

    let result;
    await act(async () => {
      result = await hook.result.current.create(input);
    });

    expect(mockedCreate).toHaveBeenCalledWith(input);
    expect(result).toEqual(created);
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: seedLotKeys.all(USER_ID)
    });
  });

  it('rethrows error and does not invalidate on non-412 error', async () => {
    mockedCreate.mockRejectedValue(new ApiError('Bad Request', 400));
    const { hook, invalidate } = setUp();

    await expect(
      act(() =>
        hook.result.current.create({
          id: SEED_LOT_ID,
          plantId: SEED_LOT_PLANT_ID,
          origin: 'purchased'
        })
      )
    ).rejects.toThrow(ApiError);
    expect(invalidate).not.toHaveBeenCalled();
  });
});

describe('useSeedLotMutations update', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    clearStoredToken();
    setStoredToken(VALID_TEST_TOKEN);
  });

  it('calls updateSeedLot and invalidates seedLotKeys.all', async () => {
    const lot = buildSeedLot();
    const patch: UpdateSeedLot = { variety: 'Reina de mayo' };
    const updated = buildSeedLot({ variety: 'Reina de mayo', version: 1 });
    mockedUpdate.mockResolvedValue(updated);
    const { hook, invalidate } = setUp();

    let result;
    await act(async () => {
      result = await hook.result.current.update(lot, patch);
    });

    expect(mockedUpdate).toHaveBeenCalledWith(lot, patch);
    expect(result).toEqual(updated);
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: seedLotKeys.all(USER_ID)
    });
  });

  it('invalidates seedLotKeys.all and rethrows on 412', async () => {
    const lot = buildSeedLot();
    const patch: UpdateSeedLot = { variety: 'Cambio' };
    mockedUpdate.mockRejectedValue(new PreconditionFailedError());
    const { hook, invalidate } = setUp();

    await expect(
      act(() => hook.result.current.update(lot, patch))
    ).rejects.toThrow(PreconditionFailedError);

    expect(invalidate).toHaveBeenCalledWith({
      queryKey: seedLotKeys.all(USER_ID)
    });
  });
});

describe('useSeedLotMutations remove', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    clearStoredToken();
    setStoredToken(VALID_TEST_TOKEN);
  });

  it('calls deleteSeedLot and invalidates seedLotKeys.all', async () => {
    const lot = buildSeedLot();
    mockedDelete.mockResolvedValue(undefined);
    const { hook, invalidate } = setUp();

    await act(async () => {
      await hook.result.current.remove(lot);
    });

    expect(mockedDelete).toHaveBeenCalledWith(lot);
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: seedLotKeys.all(USER_ID)
    });
  });

  it('invalidates seedLotKeys.all and rethrows on 412', async () => {
    const lot = buildSeedLot();
    mockedDelete.mockRejectedValue(new ApiError('Precondition Failed', 412));
    const { hook, invalidate } = setUp();

    await expect(act(() => hook.result.current.remove(lot))).rejects.toThrow(
      ApiError
    );

    expect(invalidate).toHaveBeenCalledWith({
      queryKey: seedLotKeys.all(USER_ID)
    });
  });
});
