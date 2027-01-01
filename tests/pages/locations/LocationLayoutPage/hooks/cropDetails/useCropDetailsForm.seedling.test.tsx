import { act } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { toastStore } from '../../../../../../src/shared/toast/toastStore';
import { CROP_ORIGINS } from '../../../../../../src/shared/utils/cropOrigin';
import {
  apply,
  correctCrops,
  DAY,
  ESTIMATED,
  estimate,
  FROM_LUNA,
  FROM_SOL,
  LATER,
  mark,
  notices,
  plant,
  PLANTED,
  renderForm,
  savedCrop,
  toggleNurseryErasure,
  writeNursery,
  type Form
} from '../../../../../test-utils/seedlingForm';
import { ORIGIN_NOTICES } from '../../../../../test-utils/cropOriginField';

const SEVERAL_ORIGINS = { value: null, hint: 'Varios valores' };

beforeEach(() => {
  vi.clearAllMocks();
  toastStore.clearToasts();
});

describe('useCropDetailsForm marking a bought seedling', () => {
  it('starts with an empty day and asks for it', () => {
    const { form } = renderForm(savedCrop('a'));
    mark(form, true);
    expect(form.current.origin.plantedDay).toMatchObject({
      value: '',
      isMixed: false
    });

    expect(apply(form)).toBe('rejected');

    expect(form.current.origin.plantedDay.error).toEqual({
      message: 'Elige el día en que se plantó',
      takesFocus: true
    });
    expect(correctCrops).not.toHaveBeenCalled();
    plant(form, DAY);
    expect(form.current.origin.plantedDay.error).toBeUndefined();
    expect(apply(form)).toEqual({ a: PLANTED });
  });

  it('removes the lot only from the crops that have one', () => {
    const { form } = renderForm(
      savedCrop('a', { seedLotId: 'lot-1' }),
      savedCrop('b')
    );
    expect(form.current.origin.notices).toEqual({});
    mark(form, true);
    plant(form, DAY);
    expect(form.current.origin.notices).toEqual({
      boughtSeedling: [ORIGIN_NOTICES.logsPlanting, ORIGIN_NOTICES.removesLot]
    });

    expect(apply(form)).toEqual({
      a: { ...PLANTED, seedLotId: null },
      b: PLANTED
    });
    expect(notices()).toEqual([]);
  });

  it('does not announce a removed lot when no crop has one', () => {
    const { form } = renderForm(savedCrop('a'));
    mark(form, true);

    expect(form.current.origin.notices).toEqual({});
  });

  it('ignores the lot that was chosen before the mark', () => {
    const { form } = renderForm(savedCrop('a'));
    act(() => form.current.seedLot.onChange('lot-2'));
    mark(form, true);
    expect(form.current.seedLot.value).toBe('');
    plant(form, DAY);

    expect(apply(form)).toEqual({ a: PLANTED });
  });

  it('forgets the day and the date when the new mark is removed', () => {
    const { form } = renderForm(savedCrop('a'));
    mark(form, true);
    plant(form, DAY);
    estimate(form, true);
    mark(form, false);

    expect(form.current.hasUnapplied).toBe(false);
    mark(form, true);
    expect(form.current.origin.plantedDay.value).toBe('');
    expect(form.current.origin.estimated.isChecked).toBe(false);
  });

  it('removes the mark and keeps the sowing day', () => {
    const { form } = renderForm(savedCrop('a', ESTIMATED));
    plant(form, '');
    mark(form, false);

    expect(apply(form)).toEqual({ a: { boughtSeedling: null } });
  });

  it('allows a lot in the correction that removes the mark', () => {
    const { form } = renderForm(savedCrop('a', PLANTED));
    mark(form, false);
    act(() => form.current.seedLot.onChange('lot-2'));

    expect(apply(form)).toEqual({
      a: { boughtSeedling: null, seedLotId: 'lot-2' }
    });
  });

  it('allows another lot when the mark is still in the draft', () => {
    const { form } = renderForm(
      savedCrop('a', { seedLotId: 'lot-1' }, { ...PLANTED, seedLotId: null })
    );
    mark(form, false);
    act(() => form.current.seedLot.onChange('lot-2'));

    expect(apply(form)).toEqual({
      a: { boughtSeedling: null, seedLotId: 'lot-2' }
    });
  });

  it('corrects a mark that removed the lot and is still in the draft', () => {
    const { form } = renderForm(
      savedCrop('a', { seedLotId: 'lot-1' }, { ...PLANTED, seedLotId: null })
    );
    estimate(form, true);

    expect(apply(form)).toEqual({
      a: { boughtSeedling: { plantedAt: DAY, sownAtEstimated: true } }
    });
    expect(notices()).toEqual([]);
  });

  it('has nothing to apply when the data goes back to the saved one', () => {
    const { form } = renderForm(savedCrop('a', PLANTED));
    plant(form, LATER);
    estimate(form, true);
    expect(form.current.hasUnapplied).toBe(true);
    plant(form, DAY);
    estimate(form, false);
    expect(form.current.hasUnapplied).toBe(false);

    mark(form, false);
    mark(form, true);
    expect(form.current.hasUnapplied).toBe(false);
  });

  it('asks for the day of a seedling when it is erased', () => {
    const { form } = renderForm(savedCrop('a', PLANTED));
    plant(form, '');

    expect(apply(form)).toBe('rejected');
  });
});

describe('useCropDetailsForm with several seedlings', () => {
  it('changes the day of each seedling and keeps its estimated date', () => {
    const { form } = renderForm(
      savedCrop('a', PLANTED),
      savedCrop('b', ESTIMATED)
    );
    expect(form.current.origin).toMatchObject({
      value: CROP_ORIGINS.boughtSeedling,
      plantedDay: { value: '', isMixed: true },
      estimated: { isChecked: false, isMixed: true }
    });
    plant(form, '2026-12-20');

    expect(apply(form)).toEqual({
      a: { boughtSeedling: { plantedAt: '2026-12-20' } },
      b: { boughtSeedling: { plantedAt: '2026-12-20', sownAtEstimated: true } }
    });
  });

  it('changes the estimated date and keeps the day of each seedling', () => {
    const { form } = renderForm(
      savedCrop('a', PLANTED),
      savedCrop('b', ESTIMATED)
    );
    estimate(form, true);

    expect(apply(form)).toEqual({
      a: { boughtSeedling: { plantedAt: DAY, sownAtEstimated: true } }
    });
  });

  it('asks for the day of the crops that were not seedlings', () => {
    const { form } = renderForm(savedCrop('a', PLANTED), savedCrop('b'));
    expect(form.current.origin).toMatchObject(SEVERAL_ORIGINS);
    mark(form, true);

    expect(apply(form)).toBe('rejected');
    plant(form, LATER);
    expect(apply(form)).toEqual({
      a: { boughtSeedling: { plantedAt: LATER } },
      b: { boughtSeedling: { plantedAt: LATER } }
    });
  });

  it.each<[string, (form: Form) => void]>([
    ['day', (form) => plant(form, LATER)],
    ['estimated date', (form) => estimate(form, true)],
    ['nursery', (form) => writeNursery(form, 'Vivero Luna')]
  ])(
    'shows the %s that was changed while only some crops are still seedlings',
    (_, change) => {
      const { form, reload } = renderForm(
        savedCrop('a', PLANTED),
        savedCrop('b', {}, PLANTED)
      );
      change(form);
      reload(savedCrop('a', PLANTED), savedCrop('b'));
      expect(form.current.origin).toMatchObject(SEVERAL_ORIGINS);

      expect(form.current.origin.showsSeedling).toBe(true);
    }
  );

  it('hides the data of the seedling until every crop is marked', () => {
    const { form } = renderForm(savedCrop('a', PLANTED), savedCrop('b'));
    expect(form.current.origin.showsSeedling).toBe(false);
    mark(form, true);
    expect(form.current.origin.showsSeedling).toBe(true);
  });

  it('hides the changed day when no crop is a seedling any more', () => {
    const { form, reload } = renderForm(savedCrop('a', {}, PLANTED));
    plant(form, LATER);
    reload(savedCrop('a'));

    expect(form.current.origin.showsSeedling).toBe(false);
  });

  it('goes from several values to one, to another and back when it is discarded', () => {
    const { form } = renderForm(savedCrop('a', PLANTED), savedCrop('b'));

    mark(form, true);
    expect(form.current.origin.value).toBe(CROP_ORIGINS.boughtSeedling);
    mark(form, false);
    expect(form.current.origin.value).toBe(CROP_ORIGINS.other);
    expect(form.current.hasUnapplied).toBe(true);
    act(() => form.current.discard());

    expect(form.current.origin).toMatchObject(SEVERAL_ORIGINS);
    expect(form.current.hasUnapplied).toBe(false);
  });

  it('removes the mark only from the seedlings', () => {
    const { form } = renderForm(savedCrop('a', PLANTED), savedCrop('b'));
    mark(form, true);
    mark(form, false);

    expect(apply(form)).toEqual({ a: { boughtSeedling: null } });
  });
});

describe('useCropDetailsForm with the nursery of a seedling', () => {
  const SEEDLING = FROM_SOL.boughtSeedling;

  it.each<[string, (form: Form) => void, object]>([
    ['day', (form) => plant(form, LATER), { ...SEEDLING, plantedAt: LATER }],
    [
      'estimated date',
      (form) => estimate(form, true),
      { ...SEEDLING, sownAtEstimated: true }
    ]
  ])('keeps the nursery when the %s is corrected', (_, change, expected) => {
    const { form } = renderForm(savedCrop('a', FROM_SOL));
    expect(form.current.origin.nursery).toMatchObject({
      value: 'Vivero Sol',
      isMixed: false
    });
    change(form);

    expect(apply(form)).toEqual({ a: { boughtSeedling: expected } });
  });

  it('saves the written name without the spaces around it', () => {
    const { form } = renderForm(savedCrop('a', FROM_SOL));
    writeNursery(form, '  Vivero Luna ');
    expect(form.current.origin.nursery.value).toBe('  Vivero Luna ');

    expect(apply(form)).toEqual({ a: FROM_LUNA });
  });

  it.each(['', '   '])('removes the nursery when "%s" is left', (blank) => {
    const { form } = renderForm(savedCrop('a', FROM_SOL));
    writeNursery(form, blank);

    const changes = apply(form);

    expect(changes).toEqual({ a: PLANTED });
    expect(changes).not.toHaveProperty('a.boughtSeedling.nursery');
  });

  it('has nothing to apply when the name goes back to the saved one', () => {
    const { form } = renderForm(savedCrop('a', FROM_SOL));
    writeNursery(form, 'Vivero Luna');
    expect(form.current.hasUnapplied).toBe(true);
    writeNursery(form, 'Vivero Sol');

    expect(form.current.hasUnapplied).toBe(false);
  });

  it('loses the nursery with the rest of the data when it has another origin', () => {
    const { form } = renderForm(savedCrop('a', FROM_SOL));
    writeNursery(form, 'Vivero Luna');
    mark(form, false);

    expect(apply(form)).toEqual({ a: { boughtSeedling: null } });
  });

  it('does not touch several nurseries when a blank is written', () => {
    const { form } = renderForm(
      savedCrop('a', FROM_SOL),
      savedCrop('b', FROM_LUNA)
    );
    writeNursery(form, '  ');

    expect(form.current.origin.nursery).toMatchObject({
      value: '',
      isMixed: true,
      eraseAll: { isPending: false }
    });
    expect(form.current.hasUnapplied).toBe(false);
  });

  it('erases several nurseries in every seedling', () => {
    const { form } = renderForm(
      savedCrop('a', FROM_SOL),
      savedCrop('b', FROM_LUNA)
    );
    toggleNurseryErasure(form);
    expect(form.current.origin.nursery).toMatchObject({
      value: '',
      isMixed: false,
      eraseAll: { isPending: true }
    });

    expect(apply(form)).toEqual({ a: PLANTED, b: PLANTED });
  });

  it('changes only the seedling of a selection with a seed', () => {
    const { form } = renderForm(
      savedCrop('a', FROM_SOL),
      savedCrop('b', { sownHere: true })
    );
    writeNursery(form, 'Vivero Luna');

    expect(apply(form)).toEqual({ a: FROM_LUNA });
  });
});
