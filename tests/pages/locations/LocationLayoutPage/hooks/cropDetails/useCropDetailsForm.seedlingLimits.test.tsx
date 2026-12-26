import { act } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { CropDetails } from '../../../../../../src/components/beds/layout/CropDetailsCard/cropDetailsTypes';
import { toastStore } from '../../../../../../src/shared/toast/toastStore';
import { buildCropPlacementItem } from '../../../../../fixtures/plantInstances/buildPlantInstance';
import {
  apply,
  correctCrops,
  DAY,
  ESTIMATED,
  estimate,
  LATER,
  mark,
  notices,
  plant,
  PLANTED,
  renderForm,
  savedCrop,
  SOWN,
  type Form
} from '../../../../../test-utils/seedlingForm';

beforeEach(() => {
  vi.clearAllMocks();
  toastStore.clearToasts();
});

describe('useCropDetailsForm with the limits of a seedling', () => {
  const dayErrors = (form: Form) => [
    form.current.sowingDay.error?.message,
    form.current.seedling.plantedDay.error?.message
  ];

  it('explains a planting day after the first transplant', () => {
    const { form } = renderForm(savedCrop('a', { firstTransplantAt: DAY }));
    mark(form, true);
    plant(form, LATER);

    expect(apply(form)).toBe('rejected');
    expect(dayErrors(form)).toEqual([
      undefined,
      'a: el día en que se plantó no puede ser posterior al primer trasplante, del 4 de diciembre'
    ]);
  });

  it('explains a planting day before the sowing that was not touched', () => {
    const { form } = renderForm(savedCrop('a'));
    mark(form, true);
    plant(form, '2026-11-06');

    expect(apply(form)).toBe('rejected');
    expect(dayErrors(form)).toEqual([
      undefined,
      'a: el día en que se plantó no puede ser anterior a la siembra, el 7 de noviembre'
    ]);
  });

  it('tells apart two crops with the same name', () => {
    const tomato = (id: string, x: number) => ({
      ...savedCrop(id),
      crop: buildCropPlacementItem({
        id,
        commonName: 'Tomate',
        position: { x, y: 20 }
      })
    });
    const { form } = renderForm(tomato('a', 30), tomato('b', 90));
    mark(form, true);
    plant(form, '2026-11-06');

    expect(apply(form)).toBe('rejected');
    expect(dayErrors(form)[1]).toMatch(
      /^Tomate en 30, 20 centímetros: el día en que se plantó/
    );
  });

  it('keeps the error of the sowing day while the seedling is corrected', () => {
    const { form } = renderForm(savedCrop('a'));
    act(() => form.current.sowingDay.onChange(''));
    mark(form, true);
    expect(apply(form)).toBe('rejected');
    expect(dayErrors(form)).toEqual([
      'Elige el día de siembra',
      'Elige el día en que se plantó'
    ]);

    plant(form, DAY);

    expect(dayErrors(form)).toEqual(['Elige el día de siembra', undefined]);
  });

  it('puts the wrong order in the sowing day when it was touched', () => {
    const { form } = renderForm(savedCrop('a'));
    mark(form, true);
    plant(form, DAY);
    act(() => form.current.sowingDay.onChange(LATER));

    expect(apply(form)).toBe('rejected');
    expect(dayErrors(form)).toEqual([
      'a: la siembra no puede ser posterior al día en que se plantó, el 4 de diciembre',
      undefined
    ]);
  });

  it('accepts two new days that would not fit with the previous ones', () => {
    const { form } = renderForm(savedCrop('a', PLANTED));
    act(() => form.current.sowingDay.onChange(LATER));
    plant(form, LATER);

    expect(apply(form)).toEqual({
      a: { sownAt: LATER, boughtSeedling: { plantedAt: LATER } }
    });
  });

  it('does not blame a planting day that was not touched', () => {
    const { form } = renderForm(
      savedCrop('a', { ...PLANTED, firstTransplantAt: SOWN })
    );
    estimate(form, true);

    expect(apply(form)).toEqual({
      a: { boughtSeedling: { plantedAt: DAY, sownAtEstimated: true } }
    });
  });

  it('forgets the planting day as a limit when the mark is removed', () => {
    const { form } = renderForm(savedCrop('a', PLANTED));
    act(() => form.current.sowingDay.onChange(LATER));
    mark(form, false);

    expect(apply(form)).toEqual({
      a: { sownAt: LATER, boughtSeedling: null }
    });
  });
});

describe('useCropDetailsForm with a seedling that changed elsewhere', () => {
  it('compares the seedling data as one', () => {
    const { form, reload } = renderForm(
      savedCrop('a', PLANTED),
      savedCrop('b', PLANTED)
    );
    estimate(form, true);
    reload(
      savedCrop('a', { boughtSeedling: { plantedAt: LATER } }),
      savedCrop('b', { boughtSeedling: { plantedAt: DAY } })
    );

    expect(apply(form)).toEqual({
      b: { boughtSeedling: { plantedAt: DAY, sownAtEstimated: true } }
    });
    expect(notices()).toEqual(['a: Plantón de vivero']);
  });

  it('compares with the seedling data of the first touch', () => {
    const { form, reload } = renderForm(savedCrop('a', PLANTED));
    plant(form, '2026-12-20');
    reload(savedCrop('a', { boughtSeedling: { plantedAt: LATER } }));
    estimate(form, true);

    expect(apply(form)).toEqual({});
    expect(notices()).toEqual(['a: Plantón de vivero']);
  });

  it('starts again after the seedling data goes back to its value', () => {
    const { form, reload } = renderForm(savedCrop('a', PLANTED));
    estimate(form, true);
    estimate(form, false);
    reload(savedCrop('a', { boughtSeedling: { plantedAt: LATER } }));
    estimate(form, true);

    expect(apply(form)).toEqual({ a: ESTIMATED });
    expect(notices()).toEqual([]);
  });

  it('applies a lot that was chosen after seeing the one of the other device', () => {
    const { form, reload } = renderForm(savedCrop('a', PLANTED));
    mark(form, false);
    reload(savedCrop('a', { seedLotId: 'lot-1' }));
    act(() => form.current.seedLot.onChange('lot-2'));

    expect(apply(form)).toEqual({ a: { seedLotId: 'lot-2' } });
    expect(notices()).toEqual([]);
  });

  it('keeps the chosen lot when the mark made elsewhere is removed', () => {
    const { form, reload } = renderForm(savedCrop('a'));
    act(() => form.current.seedLot.onChange('lot-2'));
    reload(savedCrop('a', PLANTED));
    mark(form, false);

    expect(form.current.seedLot.value).toBe('lot-2');
    expect(apply(form)).toEqual({
      a: { boughtSeedling: null, seedLotId: 'lot-2' }
    });
  });

  it('does not take the undone mark of a new crop for a change elsewhere', () => {
    const newCrop = (details: Partial<CropDetails> = {}) => ({
      ...savedCrop('a', details),
      saved: undefined
    });
    const { form, reload } = renderForm(newCrop(PLANTED));
    estimate(form, true);
    reload(newCrop());

    expect(apply(form)).toEqual({});
    expect(notices()).toEqual([]);
  });

  it('loses a correction of a seedling that is no longer one', () => {
    const { form, reload } = renderForm(savedCrop('a', PLANTED));
    plant(form, LATER);
    reload(savedCrop('a'));

    expect(apply(form)).toEqual({});
    expect(notices()).toEqual(['a: Plantón de vivero']);
  });

  it('loses the mark together with the lot that changed', () => {
    const { form, reload } = renderForm(savedCrop('a', { seedLotId: 'lot-1' }));
    mark(form, true);
    plant(form, DAY);
    act(() => form.current.notes.onChange('Con tutor'));
    reload(savedCrop('a', { seedLotId: 'lot-2' }));

    expect(apply(form)).toEqual({ a: { notes: 'Con tutor' } });
    expect(notices()).toEqual(['a: Plantón de vivero; a: Lote de semillas']);
  });

  it('removes the lot that was already on screen when the crop was marked', () => {
    const { form, reload } = renderForm(savedCrop('a', { seedLotId: 'lot-1' }));
    act(() => form.current.seedLot.onChange('lot-3'));
    reload(savedCrop('a', { seedLotId: 'lot-2' }));
    mark(form, true);
    plant(form, DAY);

    expect(apply(form)).toEqual({ a: { ...PLANTED, seedLotId: null } });
    expect(notices()).toEqual([]);
  });

  it('does not ask for the day of a crop whose mark is discarded', () => {
    const { form, reload } = renderForm(savedCrop('a', { seedLotId: 'lot-1' }));
    mark(form, true);
    reload(savedCrop('a', { seedLotId: 'lot-2' }));

    expect(apply(form)).toEqual({});
    expect(notices()).toHaveLength(1);
  });

  it('says nothing when the other device made the same mark', () => {
    const { form, reload } = renderForm(savedCrop('a', { seedLotId: 'lot-1' }));
    mark(form, true);
    plant(form, DAY);
    reload(savedCrop('a', PLANTED));

    expect(apply(form)).toEqual({});
    expect(notices()).toEqual([]);
  });

  it('loses the chosen lot of a crop that became a seedling', () => {
    const { form, reload } = renderForm(savedCrop('a'));
    act(() => form.current.seedLot.onChange('lot-2'));
    reload(savedCrop('a', PLANTED));

    expect(apply(form)).toEqual({});
    expect(notices()).toEqual(['a: Lote de semillas']);
  });

  it('does not take a mark undone or redone here for a change elsewhere', () => {
    const { form, reload } = renderForm(savedCrop('a', {}, PLANTED));
    estimate(form, true);
    reload(savedCrop('a'));
    expect(apply(form)).toEqual({});

    act(() => form.current.seedLot.onChange('lot-2'));
    reload(savedCrop('a', {}, PLANTED));
    correctCrops.mockClear();
    expect(apply(form)).toEqual({});

    expect(notices()).toEqual([]);
  });

  it('corrects the current day when an own correction was undone', () => {
    const { form, reload } = renderForm(savedCrop('a', PLANTED, ESTIMATED));
    estimate(form, false);
    reload(
      savedCrop('a', PLANTED, {
        boughtSeedling: { plantedAt: LATER, sownAtEstimated: true }
      })
    );

    expect(apply(form)).toEqual({
      a: { boughtSeedling: { plantedAt: LATER } }
    });
    expect(notices()).toEqual([]);
  });
});
