import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  CROP_DETAILS_STATUSES,
  type CropDetails,
  type CropDetailsStatus
} from '../../../../../src/components/beds/layout/CropDetailsCard/cropDetailsTypes';
import { useCropDuplication } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useCropDuplication';
import {
  TOAST_VARIANTS,
  toastStore
} from '../../../../../src/shared/toast/toastStore';
import type {
  CropPlacementItem,
  LayoutCreateInput
} from '../../../../../src/types/PlantInstance/plantPlacementTypes';
import { buildResolvedBed } from '../../../../fixtures/layoutTouchFixtures';
import { buildCropDetails } from '../../../../fixtures/plantInstances/buildCropDetails';
import {
  buildCropPlacementItem,
  buildNewCrop
} from '../../../../fixtures/plantInstances/buildPlantInstance';

const BED = buildResolvedBed({ width: 400, height: 400 });
const { ready, error } = CROP_DETAILS_STATUSES;
const WARNING = {
  message:
    'Revisa las copias: puede faltarles la variedad o el origen «Semilla, sembrada en el huerto», porque no se han podido cargar los datos del cultivo.',
  variant: TOAST_VARIANTS.warning
};

const UNKNOWN = buildCropPlacementItem({
  id: 'unknown',
  bedId: BED.id,
  vitalRadius: 10,
  position: { x: 50, y: 50 }
});
const CORRECTED = buildCropPlacementItem({
  id: 'corrected',
  bedId: BED.id,
  vitalRadius: 10,
  position: { x: 150, y: 50 },
  variety: 'Rosa',
  sownHere: false
});
const NEW = buildNewCrop({
  id: 'new',
  bedId: BED.id,
  vitalRadius: 10,
  position: { x: 250, y: 50 }
});

function duplicate(
  crops: readonly CropPlacementItem[],
  status: CropDetailsStatus,
  loaded: Partial<CropDetails> = {}
) {
  const addCrops = vi.fn((inputs: readonly LayoutCreateInput[]) =>
    inputs.map((_, index) => `copy-${index}`)
  );
  const setSelectedCropIds = vi.fn();
  const { result } = renderHook(() =>
    useCropDuplication({
      selectedCropIds: new Set(crops.map(({ id }) => id)),
      setSelectedCropIds,
      activeCrops: crops,
      beds: [BED],
      cropsByBed: new Map([[BED.id, crops]]),
      addCrops,
      cropDetails: {
        status,
        crops: crops.map((crop) => ({
          crop,
          details: buildCropDetails(loaded)
        }))
      }
    })
  );
  act(() => result.current());
  const copies = addCrops.mock.calls.flatMap(([inputs]) => inputs);
  return {
    copies,
    varieties: copies.map(({ variety }) => variety),
    setSelectedCropIds
  };
}

describe('useCropDuplication', () => {
  beforeEach(() => {
    toastStore.clearToasts();
  });

  it('does not warn about a crop that has no variety', () => {
    const { varieties, setSelectedCropIds } = duplicate([UNKNOWN], ready);

    expect(varieties).toEqual([undefined]);
    expect(setSelectedCropIds).toHaveBeenCalledExactlyOnceWith(
      new Set(['copy-0'])
    );
    expect(toastStore.getSnapshot()).toEqual([]);
  });

  it('copies a received crop as a new one that never arrived', () => {
    const received = { ...UNKNOWN, arrival: { arrivedAt: '2026-05-12' } };

    const { copies } = duplicate([received], ready);

    expect(copies).toHaveLength(1);
    expect(copies[0]).not.toHaveProperty('arrival');
    expect(copies[0]).toMatchObject({ plantId: UNKNOWN.plantId });
  });

  it('warns after a failed load when any variety is unknown', () => {
    const { varieties } = duplicate([CORRECTED, UNKNOWN], error, {
      variety: 'Antigua'
    });

    expect(varieties).toEqual(['Rosa', undefined]);
    expect(toastStore.getSnapshot()).toEqual([
      expect.objectContaining(WARNING)
    ]);
  });

  it('does not warn after a failed load when the draft has the data of every crop', () => {
    const { varieties } = duplicate([CORRECTED, NEW], error);

    expect(varieties).toEqual(['Rosa', undefined]);
    expect(toastStore.getSnapshot()).toEqual([]);
  });

  it('confirms the copy of a crop loaded as sown in the garden', () => {
    const { copies } = duplicate([UNKNOWN], ready, { sownHere: true });

    expect(copies).toEqual([expect.objectContaining({ sownHere: true })]);
    expect(toastStore.getSnapshot()).toEqual([]);
  });

  it('does not confirm the copy of a crop that was transplanted', () => {
    const { copies } = duplicate([UNKNOWN], ready, {
      sownHere: true,
      firstTransplantAt: '2026-12-10'
    });

    expect(copies).toHaveLength(1);
    expect(copies[0]).not.toHaveProperty('sownHere');
    expect(toastStore.getSnapshot()).toEqual([]);
  });

  it('does not confirm the copy of a crop corrected to a bought seedling', () => {
    const { copies } = duplicate([UNKNOWN], ready, {
      sownHere: true,
      boughtSeedling: { plantedAt: '2026-12-01' }
    });

    expect(copies).toHaveLength(1);
    expect(copies[0]).not.toHaveProperty('sownHere');
    expect(copies[0]).not.toHaveProperty('boughtSeedling');
  });

  it('warns after a failed load when only the origin is unknown', () => {
    const { copies } = duplicate([{ ...UNKNOWN, variety: 'Raf' }], error, {
      sownHere: true
    });

    expect(copies).toHaveLength(1);
    expect(copies[0]).not.toHaveProperty('sownHere');
    expect(toastStore.getSnapshot()).toEqual([
      expect.objectContaining(WARNING)
    ]);
  });

  it('keeps the selection without warning when no copy fits', () => {
    const { varieties, setSelectedCropIds } = duplicate(
      [{ ...UNKNOWN, vitalRadius: BED.width }],
      error
    );

    expect(varieties).toEqual([]);
    expect(setSelectedCropIds).not.toHaveBeenCalled();
    expect(toastStore.getSnapshot()).toEqual([]);
  });
});
