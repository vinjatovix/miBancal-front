import { useState, type Dispatch, type SetStateAction } from 'react';

import type {
  CorrectedField,
  CorrectedValues
} from '../layoutPlantingDraftCorrections';

export interface CropFieldError {
  readonly message: string;
}

interface CropDetailsFormValues {
  readonly targetIds: ReadonlySet<string>;
  readonly touched: CorrectedValues;
  readonly errors: Partial<Record<CorrectedField, CropFieldError>>;
}

export interface CropDetailsFormState {
  readonly form: CropDetailsFormValues;
  readonly setForm: Dispatch<SetStateAction<CropDetailsFormValues>>;
}

export const EMPTY_FORM: CropDetailsFormValues = {
  targetIds: new Set(),
  touched: {},
  errors: {}
};

export function hasTouchedFields({ touched }: CropDetailsFormValues): boolean {
  return Object.keys(touched).length > 0;
}

export function useCropDetailsFormState(): CropDetailsFormState {
  const [form, setForm] = useState(EMPTY_FORM);
  return { form, setForm };
}
