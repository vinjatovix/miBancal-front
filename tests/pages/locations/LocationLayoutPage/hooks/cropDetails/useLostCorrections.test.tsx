import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import { useLostCorrections } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/cropDetails/useLostCorrections';
import type { CropCorrections } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/layoutPlantingDraftCorrections';
import { useCropCorrectionState } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/useCropCorrectionState';
import {
  TOAST_VARIANTS,
  toastStore
} from '../../../../../../src/shared/toast/toastStore';
import type { CropRemoval } from '../../../../../../src/types/PlantInstance/plantPlacementTypes';
import {
  buildCropCorrection,
  CORRECTED_SOWING_DAY,
  SAVED_SOWING_DAY
} from '../../../../../fixtures/plantInstances/buildCropCorrection';
import { buildCropDetails } from '../../../../../fixtures/plantInstances/buildCropDetails';
import { buildCropPlacementItem } from '../../../../../fixtures/plantInstances/buildPlantInstance';

const OTHER_DAY = '2026-12-10';
const CORRECTIONS: CropCorrections = new Map([
  ['tomato', buildCropCorrection({ cropName: 'Tomate' })],
  ['lettuce', buildCropCorrection({ cropName: 'Lechuga' })]
]);
const PLAN = new Map(
  ['tomato', 'lettuce'].map((id) => [id, buildCropPlacementItem({ id })])
);

interface Props {
  readonly isSettled: boolean;
  readonly days?: Readonly<Record<string, string>>;
  readonly plan?: typeof PLAN;
  readonly removals?: ReadonlyMap<string, CropRemoval>;
}

const NO_REMOVALS: ReadonlyMap<string, CropRemoval> = new Map();

function renderCorrections(initialProps: Props) {
  const view = renderHook(
    ({ isSettled, days = {}, plan = PLAN, removals = NO_REMOVALS }: Props) => {
      const correctionState = useCropCorrectionState();
      useLostCorrections({
        isSettled,
        correctionState,
        removals,
        detailsById: new Map(
          Object.entries(days).map(([id, sownAt]) => [
            id,
            buildCropDetails({ sownAt })
          ])
        ),
        serverById: plan
      });
      return correctionState;
    },
    { initialProps }
  );
  act(() => view.result.current.setCorrections(CORRECTIONS));
  return view;
}

function messages() {
  return toastStore
    .getSnapshot()
    .map(({ message, variant }) => ({ message, variant }));
}

beforeEach(() => {
  toastStore.clearToasts();
});

describe('useLostCorrections', () => {
  it('deletes a lost correction and names the crop and the data once', () => {
    const { result } = renderCorrections({
      isSettled: true,
      days: { tomato: OTHER_DAY, lettuce: SAVED_SOWING_DAY }
    });

    expect(messages()).toEqual([
      {
        message:
          'Se ha descartado tu corrección porque el dato cambió en otro sitio. Tomate: Día de siembra',
        variant: TOAST_VARIANTS.warning
      }
    ]);
    expect([...result.current.corrections.keys()]).toEqual(['lettuce']);
  });

  it('joins several losses in one notice', () => {
    renderCorrections({
      isSettled: true,
      days: { tomato: OTHER_DAY, lettuce: OTHER_DAY }
    });

    expect(messages()).toHaveLength(1);
    expect(messages()[0].message).toContain(
      'Tomate: Día de siembra; Lechuga: Día de siembra'
    );
  });

  it('forgets without notice a correction that the server already has', () => {
    const { result } = renderCorrections({
      isSettled: true,
      days: { tomato: CORRECTED_SOWING_DAY }
    });

    expect(messages()).toEqual([]);
    expect([...result.current.corrections.keys()]).toEqual(['lettuce']);
  });

  it('also gives notice for a crop that waits to be retired', () => {
    const removals = new Map<string, CropRemoval>([
      ['tomato', { reason: 'harvested', endedAt: SAVED_SOWING_DAY }]
    ]);
    const { result } = renderCorrections({
      isSettled: true,
      days: { tomato: OTHER_DAY },
      removals
    });

    expect(messages()).toHaveLength(1);
    expect(result.current.corrections.has('tomato')).toBe(false);
  });

  it('waits while the plan is saved, so a retired crop gives no notice', () => {
    const { result, rerender } = renderCorrections({ isSettled: true });

    rerender({
      isSettled: false,
      plan: new Map([['lettuce', buildCropPlacementItem({ id: 'lettuce' })]])
    });
    expect(result.current.corrections.size).toBe(2);
    act(() => result.current.setCorrections(new Map()));
    rerender({ isSettled: true, plan: new Map() });

    expect(messages()).toEqual([]);
  });
});
