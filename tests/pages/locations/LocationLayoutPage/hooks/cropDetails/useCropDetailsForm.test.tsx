import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { CropDetails } from '../../../../../../src/components/beds/layout/CropDetailsCard/cropDetailsTypes';
import type { DetailedCrop } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/cropDetails/cropDetailsOf';
import { useCropDetailsForm } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/cropDetails/useCropDetailsForm';
import { useCropDetailsFormState } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/cropDetails/useCropDetailsFormState';
import { buildCropDetails } from '../../../../../fixtures/plantInstances/buildCropDetails';
import { buildCropPlacementItem } from '../../../../../fixtures/plantInstances/buildPlantInstance';

const TODAY = '2026-12-25';
const SAVED_DAY = '2026-11-07';
const NEW_DAY = '2026-12-04';
const correctCrops = vi.fn();

function crop(
  id: string,
  details: Partial<CropDetails> = {},
  commonName = 'Tomate'
): DetailedCrop {
  return {
    crop: buildCropPlacementItem({
      id,
      commonName,
      position: { x: 30.4, y: 20 }
    }),
    details: buildCropDetails({ sownAt: SAVED_DAY, version: 2, ...details })
  };
}

function renderForm(...initialCrops: readonly DetailedCrop[]) {
  return renderHook(
    ({ crops }: { crops: readonly DetailedCrop[] }) =>
      useCropDetailsForm({
        state: useCropDetailsFormState(),
        selected: {
          crops,
          cropIds: new Set(crops.map((item) => item.crop.id))
        },
        today: TODAY,
        correctCrops
      }),
    { initialProps: { crops: initialCrops } }
  );
}

type Result = ReturnType<typeof renderForm>['result'];

function choose(result: Result, day: string): void {
  act(() => result.current.sowingDay.onChange(day));
}

function apply(result: Result): boolean {
  let isApplied = false;
  act(() => {
    isApplied = result.current.apply();
  });
  return isApplied;
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('useCropDetailsForm', () => {
  it('shows the shared day of the selection with nothing to apply', () => {
    const { result } = renderForm(crop('a'), crop('b'));

    expect(result.current.sowingDay).toMatchObject({
      value: SAVED_DAY,
      isMixed: false
    });
    expect(result.current.hasUnapplied).toBe(false);
  });

  it('applies the chosen day to every selected crop', () => {
    const { result } = renderForm(crop('a'), crop('b', { sownAt: TODAY }));
    expect(result.current.sowingDay).toMatchObject({
      value: '',
      isMixed: true
    });

    choose(result, NEW_DAY);
    expect(result.current.hasUnapplied).toBe(true);
    expect(result.current.sowingDay.isMixed).toBe(false);
    expect(apply(result)).toBe(true);

    const [corrected] = correctCrops.mock.calls[0];
    expect(corrected).toEqual([
      {
        cropId: 'a',
        cropName: 'Tomate',
        values: {
          sownAt: SAVED_DAY,
          sownHere: false,
          boughtSeedling: null,
          seedLotId: null,
          variety: null,
          notes: null
        },
        changes: { sownAt: NEW_DAY },
        dates: {
          sownAt: SAVED_DAY,
          plantedAt: null,
          arrivedAt: null,
          lastTransplantAt: null
        },
        version: 2
      },
      expect.objectContaining({
        cropId: 'b',
        changes: { sownAt: NEW_DAY },
        values: expect.objectContaining({ sownAt: TODAY })
      })
    ]);
    expect(result.current.hasUnapplied).toBe(false);
  });

  it('has nothing to apply when the day goes back to its value', () => {
    const { result } = renderForm(crop('a'));

    choose(result, NEW_DAY);
    choose(result, SAVED_DAY);

    expect(result.current.hasUnapplied).toBe(false);
  });

  it('asks for the day when it is empty and clears the error on change', () => {
    const { result } = renderForm(crop('a'));
    choose(result, '');

    expect(apply(result)).toBe(false);
    expect(result.current.sowingDay.error?.message).toBe(
      'Elige el día de siembra'
    );
    expect(correctCrops).not.toHaveBeenCalled();

    choose(result, NEW_DAY);
    expect(result.current.sowingDay.error).toBeUndefined();
  });

  it.each<[Partial<CropDetails>, string]>([
    [
      { firstTransplantAt: '2026-12-01' },
      'Lechuga: la siembra no puede ser posterior al primer trasplante, del 1 de diciembre'
    ],
    [
      { boughtSeedling: { plantedAt: '2025-12-01' } },
      'Lechuga: la siembra no puede ser posterior al día en que se plantó, el 1 de diciembre de 2025'
    ],
    [
      { germinatedAt: '2026-12-01' },
      'Lechuga: la siembra no puede ser posterior al día en que brotó, el 1 de diciembre'
    ]
  ])('corrects no crop when one of them has the limit %o', (limit, message) => {
    const { result } = renderForm(crop('a'), crop('b', limit, 'Lechuga'));
    choose(result, NEW_DAY);

    expect(apply(result)).toBe(false);

    expect(result.current.sowingDay.error?.message).toBe(message);
    expect(correctCrops).not.toHaveBeenCalled();
    expect(result.current.hasUnapplied).toBe(true);
  });

  it('adds the position when several selected crops share the name', () => {
    const { result } = renderForm(
      crop('a'),
      crop('b', { germinatedAt: '2026-12-01' })
    );
    choose(result, NEW_DAY);
    apply(result);

    expect(result.current.sowingDay.error?.message).toMatch(
      /^Tomate en 30, 20 centímetros: la siembra/
    );
  });

  it('keeps the day for the crops that are left', () => {
    const { result, rerender } = renderForm(crop('a'), crop('b'));
    choose(result, NEW_DAY);

    rerender({ crops: [crop('b')] });
    expect(result.current.sowingDay.value).toBe(NEW_DAY);
    apply(result);

    expect(correctCrops.mock.calls[0][0]).toHaveLength(1);
  });

  it('forgets the day when the whole selection disappears', () => {
    const { result, rerender } = renderForm(crop('a'));
    choose(result, NEW_DAY);

    rerender({ crops: [] });
    expect(result.current.hasUnapplied).toBe(false);

    rerender({ crops: [crop('a')] });
    expect(result.current.sowingDay.value).toBe(SAVED_DAY);
  });

  it('forgets the day when other crops are selected', () => {
    const { result, rerender } = renderForm(crop('a'));
    choose(result, NEW_DAY);

    rerender({ crops: [crop('a'), crop('b')] });

    expect(result.current.hasUnapplied).toBe(false);
  });

  it('forgets the day when it is discarded', () => {
    const { result } = renderForm(crop('a'));
    choose(result, NEW_DAY);

    act(() => result.current.discard());

    expect(result.current.sowingDay.value).toBe(SAVED_DAY);
    expect(result.current.hasUnapplied).toBe(false);
  });
});
