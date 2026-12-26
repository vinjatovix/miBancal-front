import { act, renderHook } from '@testing-library/react';
import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { CropCorrections } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/layoutPlantingDraftCorrections';
import { useSeedLotCorrection } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useSeedLotCorrection';
import { AuthProvider } from '../../../../../src/shared/auth/AuthContext';
import { setStoredToken } from '../../../../../src/shared/auth/session';
import { seedLotKeys } from '../../../../../src/shared/reactQuery/seedLotKeys';
import { VALID_TEST_TOKEN } from '../../../../fixtures/auth/authFixtures';
import { buildCropCorrection } from '../../../../fixtures/plantInstances/buildCropCorrection';
import { buildCropPlacementItem } from '../../../../fixtures/plantInstances/buildPlantInstance';
import { createTestQueryClient } from '../../../../test-utils/createTestQueryClient';
import { TEST_USER_ID } from '../../../../test-utils/providersWrapper';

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
const NO_CORRECTIONS: CropCorrections = new Map();
const SERVER_CROPS = new Map([
  [
    'saved',
    buildCropPlacementItem({
      id: 'saved',
      bedId: BED_ID,
      plantId: 'plant-lettuce',
      commonName: 'Lechuga'
    })
  ]
]);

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
          corrections: NO_CORRECTIONS,
          serverById: SERVER_CROPS,
          replacePendingSeedLot
        }),
      { wrapper: createWrapper(queryClient) }
    );

    expect(result.current.isOpen).toBe(false);
    expect(result.current.items).toEqual([]);
  });

  it('opens dialog, populates rejected items and invalidates seed lot queries for their plants', async () => {
    const lotsKey = (plantId: string) =>
      seedLotKeys.list(TEST_USER_ID, { plantId, all: true });
    const rejectedKeys = [
      lotsKey('plant-tomato'),
      lotsKey('plant-pepper'),
      seedLotKeys.detail(TEST_USER_ID, REJECTED_LOT_1),
      seedLotKeys.detail(TEST_USER_ID, REJECTED_LOT_2)
    ];
    const otherKeys = [
      lotsKey('plant-lettuce'),
      seedLotKeys.detail(TEST_USER_ID, 'other-lot')
    ];
    for (const key of [...rejectedKeys, ...otherKeys]) {
      queryClient.setQueryData(key, []);
    }
    const isOutdated = (key: readonly unknown[]) =>
      queryClient.getQueryState(key)?.isInvalidated;
    const { result } = renderHook(
      () =>
        useSeedLotCorrection({
          effectiveCropsByBed: cropsByBed,
          corrections: NO_CORRECTIONS,
          serverById: SERVER_CROPS,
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
    expect(rejectedKeys.map(isOutdated)).toEqual([true, true, true, true]);
    expect(otherKeys.map(isOutdated)).toEqual([false, false]);
  });

  it('applies chosen replacement for each rejected lot on confirm and closes', () => {
    const { result } = renderHook(
      () =>
        useSeedLotCorrection({
          effectiveCropsByBed: cropsByBed,
          corrections: NO_CORRECTIONS,
          serverById: SERVER_CROPS,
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

  it('names the plant of a corrected crop that waits to be retired', () => {
    const { result } = renderHook(
      () =>
        useSeedLotCorrection({
          effectiveCropsByBed: new Map(),
          corrections: new Map([
            ['other', buildCropCorrection({ changes: { seedLotId: 'lot-9' } })],
            [
              'saved',
              buildCropCorrection({ changes: { seedLotId: REJECTED_LOT_1 } })
            ]
          ]),
          serverById: SERVER_CROPS,
          replacePendingSeedLot
        }),
      { wrapper: createWrapper(queryClient) }
    );

    act(() => result.current.open([REJECTED_LOT_1]));

    expect(result.current.isOpen).toBe(true);
    expect(result.current.items).toEqual([
      {
        lotId: REJECTED_LOT_1,
        plantId: 'plant-lettuce',
        plantName: 'Lechuga'
      }
    ]);
  });

  it('closes dialog without applying replacements on close', () => {
    const { result } = renderHook(
      () =>
        useSeedLotCorrection({
          effectiveCropsByBed: cropsByBed,
          corrections: NO_CORRECTIONS,
          serverById: SERVER_CROPS,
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
