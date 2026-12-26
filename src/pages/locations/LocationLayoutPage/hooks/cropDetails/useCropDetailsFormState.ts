import { useState, type Dispatch, type SetStateAction } from 'react';

import type { CorrectedField } from '../layoutPlantingDraftCorrections';
import type { CropsAtFirstTouch } from './changedElsewhere';
import type { CropFieldErrors } from './cropDetailsErrors';

export type TouchedFields = Partial<Record<CorrectedField, string>>;

interface CropDetailsFormValues {
  readonly targetIds: ReadonlySet<string>;
  readonly touched: TouchedFields;
  readonly cropsAtFirstTouch: CropsAtFirstTouch;
  readonly errors: CropFieldErrors;
}

export interface CropDetailsFormState {
  readonly form: CropDetailsFormValues;
  readonly setForm: Dispatch<SetStateAction<CropDetailsFormValues>>;
}

export const EMPTY_FORM: CropDetailsFormValues = {
  targetIds: new Set(),
  touched: {},
  cropsAtFirstTouch: {},
  errors: {}
};

export function hasTouchedFields({
  touched
}: Pick<CropDetailsFormValues, 'touched'>): boolean {
  return Object.keys(touched).length > 0;
}

export function useCropDetailsFormState(): CropDetailsFormState {
  const [form, setForm] = useState(EMPTY_FORM);
  return { form, setForm };
}
