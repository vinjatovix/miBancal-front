import { useCallback, useRef, useState } from 'react';
import type { PlantFormState, PlantFormValidationContext } from '../types';
import {
  clearFieldErrors,
  isThermalField,
  mergeThermalErrors
} from '../utils/clearFieldErrors';
import { validatePlantForm } from '../utils/validatePlantForm';
import { validatePlantThermal } from '../utils/validatePlantThermal';

function errorsAfterChange(
  errors: Record<string, string>,
  field: keyof PlantFormState,
  nextValues: PlantFormState,
  hasAttemptedSubmit: boolean
): Record<string, string> {
  if (hasAttemptedSubmit && isThermalField(field)) {
    return mergeThermalErrors(errors, validatePlantThermal(nextValues));
  }
  return clearFieldErrors(errors, field);
}

export function usePlantFormState(initialState: PlantFormState) {
  const [values, setValues] = useState<PlantFormState>(initialState);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isDirty, setIsDirty] = useState<boolean>(false);
  const valuesRef = useRef<PlantFormState>(initialState);
  const hasAttemptedSubmitRef = useRef<boolean>(false);

  const setField = useCallback(
    <K extends keyof PlantFormState>(field: K, value: PlantFormState[K]) => {
      const nextValues = { ...valuesRef.current, [field]: value };
      valuesRef.current = nextValues;
      setValues(nextValues);
      setIsDirty(true);
      setErrors((prev) =>
        errorsAfterChange(
          prev,
          field,
          nextValues,
          hasAttemptedSubmitRef.current
        )
      );
    },
    []
  );

  const resetForm = useCallback(
    (nextState?: PlantFormState) => {
      const resetValues = nextState ?? initialState;
      valuesRef.current = resetValues;
      hasAttemptedSubmitRef.current = false;
      setValues(resetValues);
      setErrors({});
      setIsDirty(false);
    },
    [initialState]
  );

  const validate = useCallback(
    (context?: PlantFormValidationContext): boolean => {
      hasAttemptedSubmitRef.current = true;
      const nextErrors = validatePlantForm(values, context);
      setErrors(nextErrors);
      return Object.keys(nextErrors).length === 0;
    },
    [values]
  );

  return {
    values,
    errors,
    isDirty,
    setField,
    resetForm,
    validate,
    setErrors
  };
}
