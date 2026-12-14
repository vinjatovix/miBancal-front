import { act, renderHook } from '@testing-library/react';
import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import '../../../../../src/i18n/messages/seeds';
import { useDuplicatedLotCheck } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useDuplicatedLotCheck';
import { getSeedLot } from '../../../../../src/services/seedLots.service';
import { ApiError } from '../../../../../src/shared/errors/ApiError';
import { ToastProvider } from '../../../../../src/shared/toast/ToastContext';
import { toastActions } from '../../../../../src/shared/toast/useToast';
import { buildCropPlacementItem } from '../../../../fixtures/plantInstances/buildPlantInstance';
import { buildSeedLot } from '../../../../fixtures/seedLots/buildSeedLot';

vi.mock('../../../../../src/services/seedLots.service', () => ({
  getSeedLot: vi.fn()
}));

const mockedGetSeedLot = vi.mocked(getSeedLot);

function wrapper({ children }: { readonly children: React.ReactNode }) {
  return <ToastProvider>{children}</ToastProvider>;
}

describe('useDuplicatedLotCheck', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns empty set and makes no calls when crops have no seedLotId', async () => {
    const { result } = renderHook(() => useDuplicatedLotCheck(), { wrapper });
    const crop = buildCropPlacementItem({ id: 'c1', seedLotId: undefined });

    const deleted = await result.current.checkDeletedLots([crop]);

    expect(deleted.size).toBe(0);
    expect(mockedGetSeedLot).not.toHaveBeenCalled();
  });

  it('returns empty set when seed lot exists', async () => {
    mockedGetSeedLot.mockResolvedValue(buildSeedLot({ id: 'lot-1' }));
    const { result } = renderHook(() => useDuplicatedLotCheck(), { wrapper });
    const crop = buildCropPlacementItem({ id: 'c1', seedLotId: 'lot-1' });

    const deleted = await result.current.checkDeletedLots([crop]);

    expect(deleted.size).toBe(0);
    expect(mockedGetSeedLot).toHaveBeenCalledWith('lot-1');
  });

  it('returns deleted set and shows warning toast when lot is 404', async () => {
    mockedGetSeedLot.mockRejectedValue(new ApiError('Not found', 404));
    const toastSpy = vi.spyOn(toastActions, 'showToast');

    const { result } = renderHook(() => useDuplicatedLotCheck(), { wrapper });
    const crop = buildCropPlacementItem({ id: 'c1', seedLotId: 'lot-deleted' });

    let deleted: ReadonlySet<string> = new Set();
    await act(async () => {
      deleted = await result.current.checkDeletedLots([crop]);
    });

    expect(deleted.has('lot-deleted')).toBe(true);
    expect(toastSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        message: 'El lote ya no está disponible; se guardará sin lote.',
        variant: 'warning'
      })
    );
  });

  it('returns empty set and shows no warning toast on non-404 error', async () => {
    mockedGetSeedLot.mockRejectedValue(new ApiError('Server error', 500));
    const toastSpy = vi.spyOn(toastActions, 'showToast');

    const { result } = renderHook(() => useDuplicatedLotCheck(), { wrapper });
    const crop = buildCropPlacementItem({ id: 'c1', seedLotId: 'lot-error' });

    let deleted: ReadonlySet<string> = new Set();
    await act(async () => {
      deleted = await result.current.checkDeletedLots([crop]);
    });

    expect(deleted.size).toBe(0);
    expect(toastSpy).not.toHaveBeenCalled();
  });
});
