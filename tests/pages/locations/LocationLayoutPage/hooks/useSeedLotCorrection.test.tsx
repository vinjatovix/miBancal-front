import { act, renderHook } from '@testing-library/react';
import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useSeedLotCorrection } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useSeedLotCorrection';
import { AuthProvider } from '../../../../../src/shared/auth/AuthContext';
import { setStoredToken } from '../../../../../src/shared/auth/session';
import { VALID_TEST_TOKEN } from '../../../../fixtures/auth/authFixtures';
import { buildCropPlacementItem } from '../../../../fixtures/plantInstances/buildPlantInstance';
import { createTestQueryClient } from '../../../../test-utils/createTestQueryClient';

const BED_ID = 'bed-1';
const REJECTED_LOT_1 = 'lot-rejected-1';
const REJECTED_LOT_2 = 'lot-rejected-2';

const crop1 = buildCropPlacementItem({
  id: 'c1',
  bedId: BED_ID,
  plantId: 'plant-tomato',
  commonName: 'Tomate',
  seedLotId: REJECTED_LOT_1
});
const crop2 = buildCropPlacementItem({
  id: 'c2',
  bedId: BED_ID,
  plantId: 'plant-pepper',
  commonName: 'Pimiento',
  seedLotId: REJECTED_LOT_2
});

const cropsByBed = new Map([[BED_ID, [crop1, crop2]]]);

function createWrapper(queryClient: QueryClient) {
  return function Wrapper({
    children
  }: {
    readonly children: React.ReactNode;
  }) {
    return (
      <QueryClientProvider client={queryClient}>
        <AuthProvider>{children}</AuthProvider>
      </QueryClientProvider>
    );
  };
}

describe('useSeedLotCorrection', () => {
  let queryClient: QueryClient;
  let replacePendingSeedLot: ReturnType<
    typeof vi.fn<(oldId: string, newId: string | null) => void>
  >;

  beforeEach(() => {
    vi.clearAllMocks();
    setStoredToken(VALID_TEST_TOKEN);
    queryClient = createTestQueryClient();
    replacePendingSeedLot = vi.fn();
  });

  it('starts closed with empty items', () => {
    const { result } = renderHook(
      () =>
        useSeedLotCorrection({
          effectiveCropsByBed: cropsByBed,
          replacePendingSeedLot
        }),
      { wrapper: createWrapper(queryClient) }
    );

    expect(result.current.isOpen).toBe(false);
    expect(result.current.items).toEqual([]);
  });

  it('opens dialog, populates rejected items and invalidates seed lot queries for their plants', async () => {
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries');
    const { result } = renderHook(
      () =>
        useSeedLotCorrection({
          effectiveCropsByBed: cropsByBed,
          replacePendingSeedLot
        }),
      { wrapper: createWrapper(queryClient) }
    );

    act(() => {
      result.current.open([REJECTED_LOT_1, REJECTED_LOT_2]);
    });

    expect(result.current.isOpen).toBe(true);
    expect(result.current.items).toEqual([
      {
        lotId: REJECTED_LOT_1,
        plantId: 'plant-tomato',
        plantName: 'Tomate'
      },
      {
        lotId: REJECTED_LOT_2,
        plantId: 'plant-pepper',
        plantName: 'Pimiento'
      }
    ]);
    expect(invalidateSpy).toHaveBeenCalled();
  });

  it('applies chosen replacement for each rejected lot on confirm and closes', () => {
    const { result } = renderHook(
      () =>
        useSeedLotCorrection({
          effectiveCropsByBed: cropsByBed,
          replacePendingSeedLot
        }),
      { wrapper: createWrapper(queryClient) }
    );

    act(() => {
      result.current.open([REJECTED_LOT_1, REJECTED_LOT_2]);
    });

    act(() => {
      result.current.confirm(
        new Map([
          [REJECTED_LOT_1, 'new-lot-tomato'],
          [REJECTED_LOT_2, null]
        ])
      );
    });

    expect(replacePendingSeedLot).toHaveBeenCalledWith(
      REJECTED_LOT_1,
      'new-lot-tomato'
    );
    expect(replacePendingSeedLot).toHaveBeenCalledWith(REJECTED_LOT_2, null);
    expect(result.current.isOpen).toBe(false);
    expect(result.current.items).toEqual([]);
  });

  it('closes dialog without applying replacements on close', () => {
    const { result } = renderHook(
      () =>
        useSeedLotCorrection({
          effectiveCropsByBed: cropsByBed,
          replacePendingSeedLot
        }),
      { wrapper: createWrapper(queryClient) }
    );

    act(() => {
      result.current.open([REJECTED_LOT_1]);
    });
    expect(result.current.isOpen).toBe(true);

    act(() => {
      result.current.close();
    });

    expect(replacePendingSeedLot).not.toHaveBeenCalled();
    expect(result.current.isOpen).toBe(false);
    expect(result.current.items).toEqual([]);
  });
});
