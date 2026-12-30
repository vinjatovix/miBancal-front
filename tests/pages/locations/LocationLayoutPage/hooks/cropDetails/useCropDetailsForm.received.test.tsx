import { beforeEach, describe, expect, it, vi } from 'vitest';

import { toastStore } from '../../../../../../src/shared/toast/toastStore';
import {
  apply,
  chooseLot,
  mark,
  notices,
  plant,
  PLANTED,
  renderForm,
  savedCrop,
  sow,
  type Form
} from '../../../../../test-utils/seedlingForm';

const RECEIVED = { arrival: { arrivedAt: '2026-12-10' } };

describe('useCropDetailsForm with received crops', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    toastStore.clearToasts();
  });

  it.each<[string, (form: Form) => void, string]>([
    ['seed lot', (form) => chooseLot(form, 'lot-1'), 'b: Lote de semillas'],
    [
      'seedling mark',
      (form) => {
        mark(form, true);
        plant(form, '2026-12-04');
      },
      'b: Plantón de vivero'
    ]
  ])(
    'does not apply a half-made edit of the %s to a crop that turns out received',
    (_, edit, notice) => {
      const { form, reload } = renderForm(savedCrop('a'), savedCrop('b'));
      edit(form);
      reload(savedCrop('a'), savedCrop('b', RECEIVED));

      const applied = apply(form);

      expect(applied).toHaveProperty('a');
      expect(applied).not.toHaveProperty('b');
      expect(notices()).toEqual([notice]);
    }
  );

  it('forgets the edit when a received crop joins the selection', () => {
    const { form, reload } = renderForm(savedCrop('a', PLANTED));
    plant(form, '2026-12-01');
    reload(savedCrop('a', PLANTED), savedCrop('b', RECEIVED));

    expect(form.current.hasUnapplied).toBe(false);
  });

  it('does not ask for the planting day when only received crops are left', () => {
    const { form, reload } = renderForm(savedCrop('a'), savedCrop('b'));
    mark(form, true);
    reload(savedCrop('b', RECEIVED));

    expect(apply(form)).toEqual({});
  });

  it('explains a sowing day after the arrival and does not apply it', () => {
    const { form } = renderForm(savedCrop('a', RECEIVED));
    sow(form, '2026-12-11');

    expect(apply(form)).toBe('rejected');
    expect(form.current.sowingDay.error?.message).toBe(
      'a: la siembra no puede ser posterior al día en que llegó, el 10 de diciembre'
    );
  });

  it('accepts a sowing day on the day of the arrival', () => {
    const { form } = renderForm(savedCrop('a', RECEIVED));
    sow(form, '2026-12-10');

    expect(apply(form)).toEqual({ a: { sownAt: '2026-12-10' } });
  });
});
