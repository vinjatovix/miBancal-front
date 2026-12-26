import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { CropDetails } from '../../../../../../src/components/beds/layout/CropDetailsCard/cropDetailsTypes';
import type { DetailedCrop } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/cropDetails/cropDetailsOf';
import { useCropDetailsForm } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/cropDetails/useCropDetailsForm';
import { useCropDetailsFormState } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/cropDetails/useCropDetailsFormState';
import { buildCropDetails } from '../../../../../fixtures/plantInstances/buildCropDetails';
import { buildCropPlacementItem } from '../../../../../fixtures/plantInstances/buildPlantInstance';

const FIELDS = ['variety', 'notes'] as const;
type Field = (typeof FIELDS)[number];

const correctCrops = vi.fn();

function crop(id: string, details: Partial<CropDetails>): DetailedCrop {
  return {
    crop: buildCropPlacementItem({ id }),
    details: buildCropDetails(details)
  };
}

const DIFFERENT = [
  crop('a', { variety: 'Raf', notes: 'Una' }),
  crop('b', { variety: null, notes: 'Otra' })
];
const EQUAL = [
  crop('a', { variety: 'Raf', notes: 'Una' }),
  crop('b', { variety: 'Raf', notes: 'Una' })
];

function renderForm(initialCrops: readonly DetailedCrop[] = DIFFERENT) {
  return renderHook(
    ({ crops }) =>
      useCropDetailsForm({
        state: useCropDetailsFormState(),
        selected: { crops, cropIds: new Set(crops.map((c) => c.crop.id)) },
        today: '2026-12-25',
        correctCrops
      }),
    { initialProps: { crops: initialCrops } }
  );
}

type Result = ReturnType<typeof renderForm>['result'];

function write(result: Result, field: Field, text: string): void {
  act(() => result.current[field].onChange(text));
}

function toggleErasure(result: Result, field: Field): void {
  const { eraseAll } = result.current[field];
  if (!eraseAll) throw new Error('The field cannot be erased in every crop');
  act(() => eraseAll.onToggle());
}

function appliedChanges(result: Result): unknown {
  act(() => {
    result.current.apply();
  });
  return correctCrops.mock.calls[0]?.[0][0].changes;
}

describe.each(FIELDS)(
  'useCropDetailsForm erasing in every crop: %s',
  (field) => {
    beforeEach(() => {
      vi.clearAllMocks();
    });

    it('is offered only when the crops have several values', () => {
      expect(renderForm(EQUAL).result.current[field].eraseAll).toBeUndefined();
      expect(renderForm().result.current[field].eraseAll).toMatchObject({
        isPending: false
      });
    });

    it('erases only that text when it is applied', () => {
      const { result } = renderForm();

      toggleErasure(result, field);

      expect(result.current[field]).toMatchObject({
        value: '',
        isMixed: false,
        eraseAll: { isPending: true }
      });
      expect(result.current.hasUnapplied).toBe(true);
      expect(appliedChanges(result)).toEqual({ [field]: null });
    });

    it('goes back to several values when it is cancelled', () => {
      const { result } = renderForm();
      toggleErasure(result, field);

      toggleErasure(result, field);

      expect(result.current[field]).toMatchObject({
        isMixed: true,
        eraseAll: { isPending: false }
      });
      expect(result.current.hasUnapplied).toBe(false);
    });

    it.each([' ', '   ', '\n '])(
      'does not touch the field with "%s"',
      (blank) => {
        const { result } = renderForm();

        write(result, field, blank);

        expect(result.current[field]).toMatchObject({
          value: '',
          isMixed: true
        });
        expect(result.current.hasUnapplied).toBe(false);
      }
    );

    it('keeps the erasure when only spaces are written', () => {
      const { result } = renderForm();
      toggleErasure(result, field);

      write(result, field, ' ');

      expect(result.current[field]).toMatchObject({
        value: '',
        eraseAll: { isPending: true }
      });
    });

    it('replaces the erasure with a written text', () => {
      const { result } = renderForm();
      toggleErasure(result, field);

      write(result, field, 'Nuevo');

      expect(result.current[field].eraseAll).toMatchObject({
        isPending: false
      });
      expect(appliedChanges(result)).toEqual({ [field]: 'Nuevo' });
    });

    it('replaces a written text and its error with the erasure', () => {
      const { result } = renderForm();
      write(result, field, 'x'.repeat(1001));
      expect(appliedChanges(result)).toBeUndefined();
      expect(result.current[field].error).toBeDefined();

      toggleErasure(result, field);

      expect(result.current[field].error).toBeUndefined();
      expect(appliedChanges(result)).toEqual({ [field]: null });
    });

    it('forgets the erasure when other crops are selected', () => {
      const { result, rerender } = renderForm();
      toggleErasure(result, field);

      rerender({
        crops: [...DIFFERENT, crop('c', { variety: 'Rosa', notes: null })]
      });

      expect(result.current[field]).toMatchObject({
        isMixed: true,
        eraseAll: { isPending: false }
      });
      expect(result.current.hasUnapplied).toBe(false);
    });
  }
);
