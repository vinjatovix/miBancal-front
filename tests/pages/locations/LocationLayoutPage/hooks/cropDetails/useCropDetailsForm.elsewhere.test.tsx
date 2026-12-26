import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { CropDetails } from '../../../../../../src/components/beds/layout/CropDetailsCard/cropDetailsTypes';
import type { DetailedCrop } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/cropDetails/cropDetailsOf';
import { useCropDetailsForm } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/cropDetails/useCropDetailsForm';
import { useCropDetailsFormState } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/cropDetails/useCropDetailsFormState';
import { correctionRecord } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/plantingHistoryRecords';
import { toastStore } from '../../../../../../src/shared/toast/toastStore';
import { buildCropDetails } from '../../../../../fixtures/plantInstances/buildCropDetails';
import { buildCropPlacementItem } from '../../../../../fixtures/plantInstances/buildPlantInstance';

const TODAY = '2026-12-25';
const MY_DAY = '2026-12-04';
const THEIR_DAY = '2026-12-10';
const GERMINATED = '2026-12-01';
const correctCrops = vi.fn();

function savedCrop(
  id: string,
  saved: Partial<CropDetails> = {},
  pending: Partial<CropDetails> = {}
): DetailedCrop {
  return {
    crop: buildCropPlacementItem({
      id,
      commonName: 'Tomate',
      position: { x: 30, y: 20 }
    }),
    details: buildCropDetails({ ...saved, ...pending }),
    saved: buildCropDetails(saved)
  };
}

function renderForm(...initialCrops: readonly DetailedCrop[]) {
  const view = renderHook(
    ({ crops }: { crops: readonly DetailedCrop[] }) =>
      useCropDetailsForm({
        state: useCropDetailsFormState(),
        selected: {
          crops: crops.filter((c) => c.saved),
          cropIds: new Set(crops.map((c) => c.crop.id))
        },
        today: TODAY,
        correctCrops
      }),
    { initialProps: { crops: initialCrops } }
  );
  return {
    form: view.result,
    reload: (...crops: readonly DetailedCrop[]) => view.rerender({ crops })
  };
}

type Form = ReturnType<typeof renderForm>['form'];

function change(
  form: Form,
  field: 'sowingDay' | 'variety' | 'notes',
  value: string
): void {
  act(() => form.current[field].onChange(value));
}

function appliedCorrections(form: Form): unknown {
  act(() => {
    form.current.apply();
  });
  const [crops, changes] = correctCrops.mock.calls[0];
  return (correctionRecord(crops, changes)?.corrections ?? []).map(
    ({ cropId, from, to }) => ({ cropId, from, to })
  );
}

function notices(): readonly string[] {
  return toastStore.getSnapshot().map(({ message }) => message);
}

describe('useCropDetailsForm with data that changed elsewhere', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    toastStore.clearToasts();
  });

  it('compares each field with the data at its first touch', () => {
    const { form, reload } = renderForm(savedCrop('a'));
    change(form, 'variety', 'Rosa');
    reload(savedCrop('a', { variety: 'Negra', notes: 'Podada' }));
    change(form, 'notes', 'Con tutor');

    expect(appliedCorrections(form)).toEqual([
      { cropId: 'a', from: { notes: 'Podada' }, to: { notes: 'Con tutor' } }
    ]);
    expect(notices()).toEqual([expect.stringContaining('Tomate: Variedad')]);
  });

  it('keeps the first comparison while the field is still being written', () => {
    const { form, reload } = renderForm(savedCrop('a'));
    change(form, 'variety', 'Ro');
    reload(savedCrop('a', { variety: 'Negra' }));
    change(form, 'variety', 'Rosa');

    expect(appliedCorrections(form)).toEqual([]);
  });

  it('starts again after the field goes back to its value', () => {
    const { form, reload } = renderForm(savedCrop('a'));
    change(form, 'variety', 'Rosa');
    reload(savedCrop('a', { variety: 'Negra' }));
    change(form, 'variety', 'Negra');
    expect(form.current.hasUnapplied).toBe(false);
    change(form, 'variety', 'Rosa');

    expect(appliedCorrections(form)).toEqual([
      { cropId: 'a', from: { variety: 'Negra' }, to: { variety: 'Rosa' } }
    ]);
    expect(notices()).toEqual([]);
  });

  it('does not lose a change when the saved value is the correction it showed', () => {
    const { form, reload } = renderForm(
      savedCrop('a', { variety: 'Raf' }, { variety: 'Pera' })
    );
    change(form, 'variety', 'Rosa');
    reload(savedCrop('a', { variety: 'Pera' }));

    expect(appliedCorrections(form)).toEqual([
      { cropId: 'a', from: { variety: 'Pera' }, to: { variety: 'Rosa' } }
    ]);
    expect(notices()).toEqual([]);
  });

  it('names in one notice every crop that is left and its data', () => {
    const { form, reload } = renderForm(
      savedCrop('a'),
      savedCrop('b'),
      savedCrop('c')
    );
    change(form, 'sowingDay', MY_DAY);
    change(form, 'notes', 'Con tutor');
    reload(
      savedCrop('b', { sownAt: THEIR_DAY, notes: 'Podada' }),
      savedCrop('c')
    );

    expect(appliedCorrections(form)).toEqual([
      expect.objectContaining({
        cropId: 'c',
        to: { sownAt: MY_DAY, notes: 'Con tutor' }
      })
    ]);
    expect(notices()).toEqual([
      expect.stringMatching(/ Tomate: Día de siembra; Tomate: Notas$/)
    ]);
  });

  it('starts again when another crop enters the selection', () => {
    const { form, reload } = renderForm(savedCrop('a'));
    change(form, 'variety', 'Rosa');
    reload(savedCrop('a', { variety: 'Negra' }), savedCrop('b'));
    expect(form.current.hasUnapplied).toBe(false);
    change(form, 'variety', 'Rosa');

    expect(appliedCorrections(form)).toHaveLength(2);
    expect(notices()).toEqual([]);
  });

  it('does not overwrite data that was not loaded at the first touch', () => {
    const notLoaded = { ...savedCrop('b'), saved: undefined };
    const { form, reload } = renderForm(savedCrop('a'), notLoaded);
    change(form, 'variety', 'Rosa');
    reload(savedCrop('a'), savedCrop('b', { variety: 'Negra' }));

    expect(appliedCorrections(form)).toEqual([
      { cropId: 'a', from: { variety: null }, to: { variety: 'Rosa' } }
    ]);
    expect(notices()).toHaveLength(1);
  });

  it.each([
    ['sowingDay', '', { sownAt: THEIR_DAY }],
    ['variety', 'x'.repeat(101), { variety: 'Negra' }]
  ] as const)(
    'does not ask to fix a discarded value: %s',
    (field, value, theirs) => {
      const { form, reload } = renderForm(savedCrop('a'));
      change(form, field, value);
      reload(savedCrop('a', theirs));

      expect(appliedCorrections(form)).toEqual([]);
      expect(form.current[field].error).toBeUndefined();
      expect(form.current.hasUnapplied).toBe(false);
      expect(notices()).toHaveLength(1);
    }
  );

  it('discards and announces nothing until the other crops admit the day', () => {
    const { form, reload } = renderForm(savedCrop('a'), savedCrop('b'));
    change(form, 'sowingDay', MY_DAY);
    reload(
      savedCrop('a', { sownAt: THEIR_DAY }),
      savedCrop('b', { germinatedAt: GERMINATED })
    );

    act(() => {
      form.current.apply();
    });

    expect(form.current.sowingDay.error?.message).toMatch(
      /^Tomate en 30, 20 centímetros: la siembra/
    );
    expect(form.current.sowingDay.value).toBe(MY_DAY);
    expect(correctCrops).not.toHaveBeenCalled();
    expect(notices()).toEqual([]);
  });
});
