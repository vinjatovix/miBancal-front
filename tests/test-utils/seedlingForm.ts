import { act, renderHook } from '@testing-library/react';
import { vi } from 'vitest';

import type { CropDetails } from '../../src/components/beds/layout/CropDetailsCard/cropDetailsTypes';
import type { DetailedCrop } from '../../src/pages/locations/LocationLayoutPage/hooks/cropDetails/cropDetailsOf';
import { useCropDetailsForm } from '../../src/pages/locations/LocationLayoutPage/hooks/cropDetails/useCropDetailsForm';
import { useCropDetailsFormState } from '../../src/pages/locations/LocationLayoutPage/hooks/cropDetails/useCropDetailsFormState';
import { correctionRecord } from '../../src/pages/locations/LocationLayoutPage/hooks/plantingHistoryRecords';
import { toastStore } from '../../src/shared/toast/toastStore';
import { CROP_ORIGINS } from '../../src/shared/utils/cropOrigin';
import { buildCropDetails } from '../fixtures/plantInstances/buildCropDetails';
import { buildCropPlacementItem } from '../fixtures/plantInstances/buildPlantInstance';

export const SOWN = '2026-11-07';
export const DAY = '2026-12-04';
export const LATER = '2026-12-10';
export const PLANTED = { boughtSeedling: { plantedAt: DAY } };
export const ESTIMATED = {
  boughtSeedling: { plantedAt: LATER, sownAtEstimated: true }
} as const;
export const FROM_SOL = {
  boughtSeedling: { plantedAt: DAY, nursery: 'Vivero Sol' }
} as const;
export const FROM_LUNA = {
  boughtSeedling: { plantedAt: DAY, nursery: 'Vivero Luna' }
} as const;
export const correctCrops = vi.fn();

export function savedCrop(
  id: string,
  saved: Partial<CropDetails> = {},
  pending: Partial<CropDetails> = {}
): DetailedCrop {
  return {
    crop: buildCropPlacementItem({ id, commonName: id }),
    details: buildCropDetails({ sownAt: SOWN, ...saved, ...pending }),
    saved: buildCropDetails({ sownAt: SOWN, ...saved })
  };
}

export function renderForm(...initialCrops: readonly DetailedCrop[]) {
  const view = renderHook(
    ({ crops }: { crops: readonly DetailedCrop[] }) =>
      useCropDetailsForm({
        state: useCropDetailsFormState(),
        selected: { crops, cropIds: new Set(crops.map((c) => c.crop.id)) },
        today: '2026-12-25',
        correctCrops
      }),
    { initialProps: { crops: initialCrops } }
  );
  return {
    form: view.result,
    reload: (...crops: readonly DetailedCrop[]) => view.rerender({ crops })
  };
}

export type Form = ReturnType<typeof renderForm>['form'];

export const mark = (form: Form, isChecked: boolean) =>
  act(() =>
    form.current.origin.onChange(
      isChecked ? CROP_ORIGINS.boughtSeedling : CROP_ORIGINS.other
    )
  );
export const plant = (form: Form, day: string) =>
  act(() => form.current.origin.plantedDay.onChange(day));
export const chooseLot = (form: Form, lotId: string) =>
  act(() => form.current.seedLot.onChange(lotId));
export const sow = (form: Form, day: string) =>
  act(() => form.current.sowingDay.onChange(day));
export const estimate = (form: Form, isChecked: boolean) =>
  act(() => form.current.origin.estimated.onChange(isChecked));
export const writeNursery = (form: Form, name: string) =>
  act(() => form.current.origin.nursery.onChange(name));

export function toggleNurseryErasure(form: Form): void {
  const { eraseAll } = form.current.origin.nursery;
  if (!eraseAll) throw new Error('The nursery cannot be erased in every crop');
  act(() => eraseAll.onToggle());
}

export function apply(form: Form): unknown {
  let isApplied = false;
  act(() => {
    isApplied = form.current.apply();
  });
  if (!isApplied) return 'rejected';
  const record = correctionRecord(correctCrops.mock.calls[0][0]);
  return Object.fromEntries(
    (record?.corrections ?? []).map(({ cropId, to }) => [cropId, to])
  );
}

export function notices(): readonly string[] {
  return toastStore
    .getSnapshot()
    .map(({ message }) => message.replace(/^.*otro sitio\. /, ''));
}
