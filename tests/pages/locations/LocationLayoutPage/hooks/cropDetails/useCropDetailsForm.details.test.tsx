import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { CropDetails } from '../../../../../../src/components/beds/layout/CropDetailsCard/cropDetailsTypes';
import type { DetailedCrop } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/cropDetails/cropDetailsOf';
import {
  useCropDetailsForm,
  type CropDetailsForm
} from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/cropDetails/useCropDetailsForm';
import { useCropDetailsFormState } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/cropDetails/useCropDetailsFormState';
import { CROP_ORIGINS } from '../../../../../../src/shared/utils/cropOrigin';
import { buildCropDetails } from '../../../../../fixtures/plantInstances/buildCropDetails';
import { buildCropPlacementItem } from '../../../../../fixtures/plantInstances/buildPlantInstance';

const VARIETY_ERROR = 'La variedad admite 100 caracteres como máximo';
const NOTES_ERROR = 'Las notas admiten 1000 caracteres como máximo';
const correctCrops = vi.fn();

function crop(id: string, details: Partial<CropDetails> = {}): DetailedCrop {
  return {
    crop: buildCropPlacementItem({ id }),
    details: buildCropDetails(details)
  };
}

function renderForm(...crops: readonly DetailedCrop[]) {
  const selected = { crops, cropIds: new Set(crops.map((c) => c.crop.id)) };
  return renderHook(() =>
    useCropDetailsForm({
      state: useCropDetailsFormState(),
      selected,
      today: '2026-12-25',
      correctCrops
    })
  ).result;
}

type Result = ReturnType<typeof renderForm>;
type Field = 'sowingDay' | 'seedLot' | 'variety' | 'notes';

function write(result: Result, field: Field, text: string): void {
  act(() => result.current[field].onChange(text));
}

function apply(result: Result): boolean {
  let isApplied = false;
  act(() => {
    isApplied = result.current.apply();
  });
  return isApplied;
}

function appliedChanges(): unknown {
  return correctCrops.mock.calls[0][0][0].changes;
}

function errorsOf({ sowingDay, variety, notes }: CropDetailsForm) {
  return [sowingDay, variety, notes].map((field) => field.error?.message);
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('useCropDetailsForm with the seed lot, the variety and the notes', () => {
  it('shows the shared values and an empty text for the absent ones', () => {
    const result = renderForm(
      crop('a', { seedLotId: 'lot-1', variety: 'Raf' }),
      crop('b', { seedLotId: 'lot-1', variety: 'Raf' })
    );

    expect(result.current.seedLot).toMatchObject({
      value: 'lot-1',
      isMixed: false
    });
    expect(result.current.variety).toMatchObject({
      value: 'Raf',
      isMixed: false
    });
    expect(result.current.notes).toMatchObject({ value: '', isMixed: false });
  });

  it('accepts a variety of 100 characters without the outer spaces', () => {
    const variety = 'v'.repeat(100);
    const result = renderForm(crop('a'));
    write(result, 'variety', `  ${variety}  `);

    expect(apply(result)).toBe(true);
    expect(appliedChanges()).toEqual({ variety });
  });

  it('rejects a variety of 101 characters and keeps the text', () => {
    const variety = 'v'.repeat(101);
    const result = renderForm(crop('a'));
    write(result, 'variety', variety);

    expect(apply(result)).toBe(false);
    expect(errorsOf(result.current)).toEqual([
      undefined,
      VARIETY_ERROR,
      undefined
    ]);
    expect(result.current.variety.value).toBe(variety);
    expect(correctCrops).not.toHaveBeenCalled();
  });

  it('accepts notes of 1000 characters as they were written', () => {
    const notes = ` ${'n'.repeat(998)}\n`;
    const result = renderForm(crop('a'));
    write(result, 'notes', notes);

    expect(apply(result)).toBe(true);
    expect(appliedChanges()).toEqual({ notes });
  });

  it('rejects notes of 1001 characters', () => {
    const result = renderForm(crop('a'));
    write(result, 'notes', 'n'.repeat(1001));

    expect(apply(result)).toBe(false);
    expect(errorsOf(result.current)).toEqual([
      undefined,
      undefined,
      NOTES_ERROR
    ]);
  });

  it.each(['', '   ', '\n '])('erases the texts written as "%s"', (text) => {
    const result = renderForm(crop('a', { variety: 'Raf', notes: 'Nota' }));
    write(result, 'variety', text);
    write(result, 'notes', text);
    expect(result.current.variety.value).toBe(text);

    expect(apply(result)).toBe(true);
    expect(appliedChanges()).toEqual({ variety: null, notes: null });
  });

  it('changes the lot without changing the variety', () => {
    const result = renderForm(crop('a', { variety: 'Raf' }));
    write(result, 'seedLot', 'lot-2');
    expect(result.current.seedLot.value).toBe('lot-2');

    apply(result);

    expect(appliedChanges()).toEqual({ seedLotId: 'lot-2' });
  });

  it('applies a chosen lot together with the seed origin chosen later', () => {
    const result = renderForm(crop('a'));
    write(result, 'seedLot', 'lot-2');
    act(() => result.current.origin.onChange(CROP_ORIGINS.seed));

    apply(result);

    expect(appliedChanges()).toEqual({ sownHere: true, seedLotId: 'lot-2' });
  });

  it('applies only the chosen lot when the origin goes back to its value', () => {
    const result = renderForm(crop('a'));
    write(result, 'seedLot', 'lot-2');
    act(() => result.current.origin.onChange(CROP_ORIGINS.seed));
    act(() => result.current.origin.onChange(CROP_ORIGINS.other));

    apply(result);

    expect(appliedChanges()).toEqual({ seedLotId: 'lot-2' });
  });

  it('forgets a lot chosen before going back to the saved seedling', () => {
    const result = renderForm(
      crop('a', { boughtSeedling: { plantedAt: '2026-12-04' } })
    );
    act(() => result.current.origin.onChange(CROP_ORIGINS.other));
    write(result, 'seedLot', 'lot-2');
    act(() => result.current.origin.onChange(CROP_ORIGINS.boughtSeedling));

    expect(result.current.hasUnapplied).toBe(false);
  });

  it.each([
    ['a shared lot', ['lot-1', 'lot-1']],
    ['several lots', ['lot-1', null]]
  ])('removes %s from every crop', (_, [first, second]) => {
    const result = renderForm(
      crop('a', { seedLotId: first }),
      crop('b', { seedLotId: second })
    );
    write(result, 'seedLot', '');
    expect(result.current.seedLot).toMatchObject({ value: '', isMixed: false });

    apply(result);

    expect(appliedChanges()).toEqual({ seedLotId: null });
  });

  it('gives several values back when a text is written and erased again', () => {
    const result = renderForm(
      crop('a', { notes: 'Una' }),
      crop('b', { notes: 'Otra' })
    );
    expect(result.current.notes).toMatchObject({ value: '', isMixed: true });

    write(result, 'notes', 'x');
    expect(result.current.notes.isMixed).toBe(false);
    write(result, 'notes', '');

    expect(result.current.notes.isMixed).toBe(true);
    expect(result.current.hasUnapplied).toBe(false);
  });

  it('keeps the other touched fields when one goes back to its value', () => {
    const result = renderForm(crop('a', { variety: 'Raf' }));
    write(result, 'variety', 'Otra');
    write(result, 'notes', 'Nota');
    write(result, 'variety', 'Raf');

    apply(result);

    expect(appliedChanges()).toEqual({ notes: 'Nota' });
  });

  it('gives the focus to the first wrong field and clears only the changed one', () => {
    const result = renderForm(crop('a'));
    write(result, 'sowingDay', '');
    write(result, 'variety', 'v'.repeat(101));
    write(result, 'notes', 'n'.repeat(1001));
    apply(result);

    expect(result.current.sowingDay.error?.takesFocus).toBe(true);
    expect(result.current.variety.error?.takesFocus).toBe(false);
    expect(result.current.notes.error?.takesFocus).toBe(false);

    write(result, 'sowingDay', '2026-12-04');

    expect(errorsOf(result.current)).toEqual([
      undefined,
      VARIETY_ERROR,
      NOTES_ERROR
    ]);
    apply(result);
    expect(result.current.variety.error?.takesFocus).toBe(true);
  });
});
