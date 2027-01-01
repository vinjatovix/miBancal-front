import { act } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { CropDetails } from '../../../../../../src/components/beds/layout/CropDetailsCard/cropDetailsTypes';
import { toastStore } from '../../../../../../src/shared/toast/toastStore';
import { CROP_ORIGINS } from '../../../../../../src/shared/utils/cropOrigin';
import { buildCropPlacementItem } from '../../../../../fixtures/plantInstances/buildPlantInstance';
import {
  apply,
  correctCrops,
  DAY,
  ESTIMATED,
  estimate,
  FROM_SOL,
  LATER,
  mark,
  notices,
  plant,
  PLANTED,
  renderForm,
  savedCrop,
  sow,
  SOWN,
  writeNursery,
  type Form
} from '../../../../../test-utils/seedlingForm';

const FUTURE_DAY = '2027-03-03';

const newCrop = (details: Partial<CropDetails> = {}) => ({
  ...savedCrop('a', details),
  saved: undefined
});

beforeEach(() => {
  vi.clearAllMocks();
  toastStore.clearToasts();
});

describe('useCropDetailsForm with the limits of a seedling', () => {
  const dayErrors = (form: Form) => [
    form.current.sowingDay.error?.message,
    form.current.origin.plantedDay.error?.message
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

describe('useCropDetailsForm with the length of the nursery', () => {
  const LONGEST = 'x'.repeat(100);

  it('accepts 100 characters with spaces around them', () => {
    const { form } = renderForm(savedCrop('a', FROM_SOL));
    writeNursery(form, `  ${LONGEST}  `);

    expect(apply(form)).toEqual({
      a: { boughtSeedling: { plantedAt: DAY, nursery: LONGEST } }
    });
  });

  it('refuses one more character until the name is edited', () => {
    const { form } = renderForm(savedCrop('a', FROM_SOL));
    writeNursery(form, `${LONGEST}x`);

    expect(apply(form)).toBe('rejected');
    expect(correctCrops).not.toHaveBeenCalled();
    expect(form.current.origin.nursery.error).toEqual({
      message: 'El vivero admite 100 caracteres como máximo',
      takesFocus: true
    });

    writeNursery(form, LONGEST);

    expect(form.current.origin.nursery.error).toBeUndefined();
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
    expect(notices()).toEqual(['a: Origen']);
  });

  it('compares with the seedling data of the first touch', () => {
    const { form, reload } = renderForm(savedCrop('a', PLANTED));
    plant(form, '2026-12-20');
    reload(savedCrop('a', { boughtSeedling: { plantedAt: LATER } }));
    estimate(form, true);

    expect(apply(form)).toEqual({});
    expect(notices()).toEqual(['a: Origen']);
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
    expect(notices()).toEqual(['a: Origen']);
  });

  it('loses the mark together with the lot that changed', () => {
    const { form, reload } = renderForm(savedCrop('a', { seedLotId: 'lot-1' }));
    mark(form, true);
    plant(form, DAY);
    act(() => form.current.notes.onChange('Con tutor'));
    reload(savedCrop('a', { seedLotId: 'lot-2' }));

    expect(apply(form)).toEqual({ a: { notes: 'Con tutor' } });
    expect(notices()).toEqual(['a: Origen; a: Lote de semillas']);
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

  it('loses the mark when the sowing is confirmed elsewhere, with one notice', () => {
    const { form, reload } = renderForm(savedCrop('a', { seedLotId: 'lot-1' }));
    mark(form, true);
    plant(form, DAY);
    reload(savedCrop('a', { seedLotId: 'lot-1', sownHere: true }));

    expect(apply(form)).toEqual({});
    expect(notices()).toEqual(['a: Origen; a: Lote de semillas']);
  });

  it('keeps the mark of a confirmed sowing and loses only the day changed elsewhere', () => {
    const { form, reload } = renderForm(savedCrop('a', { sownHere: true }));
    sow(form, '2026-11-20');
    mark(form, true);
    plant(form, DAY);
    reload(savedCrop('a', { sownHere: true, sownAt: '2026-11-15' }));

    expect(apply(form)).toEqual({ a: { ...PLANTED, sownHere: false } });
    expect(notices()).toEqual(['a: Día de siembra']);
  });

  it('loses a future day when the sowing is confirmed elsewhere', () => {
    const { form, reload } = renderForm(savedCrop('a'));
    sow(form, FUTURE_DAY);
    reload(savedCrop('a', { sownHere: true }));

    expect(apply(form)).toEqual({});
    expect(notices()).toEqual(['a: Día de siembra; a: Origen']);
  });

  it.each<[string, Partial<CropDetails>]>([
    ['another origin', {}],
    ['a seedling', PLANTED]
  ])(
    'loses the seed chosen for %s when the day moves to the future elsewhere',
    (_, saved) => {
      const { form, reload } = renderForm(savedCrop('a', saved));
      act(() => form.current.origin.onChange(CROP_ORIGINS.seed));
      reload(savedCrop('a', { ...saved, sownAt: FUTURE_DAY }));

      expect(apply(form)).toEqual({});
      expect(notices()).toEqual(['a: Origen']);
    }
  );

  it('compares an origin chosen again with the data of that moment', () => {
    const { form, reload } = renderForm(savedCrop('a'));
    act(() => form.current.origin.onChange(CROP_ORIGINS.seed));
    mark(form, false);
    reload(savedCrop('a', { sownHere: true }));
    mark(form, false);

    expect(apply(form)).toEqual({ a: { sownHere: false } });
    expect(notices()).toEqual([]);
  });

  it('does not confirm a new crop whose future day was redone', () => {
    const { form, reload } = renderForm(newCrop());
    act(() => form.current.origin.onChange(CROP_ORIGINS.seed));
    reload(newCrop({ sownAt: FUTURE_DAY }));

    expect(apply(form)).toEqual({});
    expect(notices()).toEqual([]);
  });

  it('says nothing when the person takes the chosen seed back to a future day', () => {
    const { form } = renderForm(savedCrop('a', { sownAt: FUTURE_DAY }));
    sow(form, SOWN);
    act(() => form.current.origin.onChange(CROP_ORIGINS.seed));
    sow(form, FUTURE_DAY);

    expect(apply(form)).toEqual({});
    expect(notices()).toEqual([]);
  });

  it('loses the removed confirmation with the day changed elsewhere', () => {
    const { form, reload } = renderForm(savedCrop('a', { sownHere: true }));
    sow(form, '2026-11-20');
    mark(form, false);
    reload(savedCrop('a', { sownHere: true, sownAt: '2026-11-15' }));

    expect(apply(form)).toEqual({});
    expect(notices()).toEqual(['a: Día de siembra; a: Origen']);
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
