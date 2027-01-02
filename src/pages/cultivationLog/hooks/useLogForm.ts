import { useCallback, useRef, useState } from 'react';

import { useToastActions } from '../../../shared/toast/useToast';
import type { CultivationLogEntry } from '../../../types/CultivationLog/CultivationLogEntry';
import { LOG_SCOPES } from '../../../types/CultivationLog/cultivationLogValues';
import { buildLogRequest } from '../utils/buildLogRequest';
import type { LogCrop } from '../utils/logGarden';
import {
  changeLogForm,
  initialLogFormValues,
  type AnomalyCategoryLookup,
  type LogFormField,
  type LogFormValues
} from '../utils/logForm';
import {
  effectOfSave,
  saveLogEntry,
  type LogSaveEffect
} from '../utils/logFormSubmit';
import { validateLogForm, type LogFormErrors } from '../utils/validateLogForm';
import { useCultivationLogMutations } from './useCultivationLogMutations';

export interface LogFormOptions {
  readonly today: string;
  readonly cropsById: ReadonlyMap<string, LogCrop>;
  readonly categoryOf: AnomalyCategoryLookup;
  readonly isBlocked?: boolean;
  readonly resolveCropSetPlants?: (
    cropKey: string,
    bedId: string,
    date: string
  ) => readonly string[];
  readonly onBeforeSave?: () => void;
  readonly onSaved: (entry: CultivationLogEntry) => void;
}

export interface LogFormState {
  readonly values: LogFormValues;
  readonly errors: LogFormErrors;
  readonly isSaving: boolean;
  readonly focusRequest: number;
  readonly change: (patch: Partial<LogFormValues>) => void;
  readonly submit: () => Promise<void>;
}

const ERROR_FIELD_OF_VALUE: Readonly<
  Record<keyof LogFormValues, LogFormField>
> = {
  scope: 'plantInstanceId',
  bedId: 'bedId',
  plantInstanceId: 'plantInstanceId',
  cropKey: 'cropKey',
  plantInstanceIds: 'plantInstanceIds',
  type: 'type',
  date: 'date',
  plantId: 'plantId',
  liters: 'liters',
  grams: 'grams',
  gardenInputSlug: 'product',
  productName: 'product',
  method: 'method',
  amount: 'amount',
  amountUnit: 'amount',
  concentration: 'concentration',
  concentrationUnit: 'concentration',
  kind: 'kind',
  intensity: 'intensity',
  material: 'material',
  soilMethod: 'soilMethod',
  target: 'target',
  anomalySlug: 'anomalySlug',
  notes: 'notes'
};

function isFormValueKey(key: string): key is keyof LogFormValues {
  return Object.hasOwn(ERROR_FIELD_OF_VALUE, key);
}

export function withoutErrorsOf(
  errors: LogFormErrors,
  patch: Partial<LogFormValues>
): LogFormErrors {
  const cleared = new Set<string>(
    Object.keys(patch)
      .filter(isFormValueKey)
      .map((key) => ERROR_FIELD_OF_VALUE[key])
  );
  return Object.fromEntries(
    Object.entries(errors).filter(([field]) => !cleared.has(field))
  );
}

export function useLogForm({
  today,
  cropsById,
  categoryOf,
  isBlocked = false,
  resolveCropSetPlants,
  onBeforeSave,
  onSaved
}: LogFormOptions): LogFormState {
  const [values, setValues] = useState(() => initialLogFormValues(today));
  const [errors, setErrors] = useState<LogFormErrors>({});
  const [isSaving, setIsSaving] = useState(false);
  const [focusRequest, setFocusRequest] = useState(0);
  const [entryId, setEntryId] = useState(() => crypto.randomUUID());
  const savingRef = useRef(false);
  const unconfirmedRef = useRef(false);
  const { record, verify } = useCultivationLogMutations();
  const { showToast } = useToastActions();

  const apply = useCallback(
    (effect: LogSaveEffect) => {
      if (effect.kind === 'saved') {
        onSaved(effect.entry);
        return;
      }
      const { errors: serverErrors, toast, renewsId } = effect;
      if (renewsId) setEntryId(crypto.randomUUID());
      if (serverErrors) {
        setErrors(serverErrors);
        setFocusRequest((count) => count + 1);
      }
      if (toast) showToast({ message: toast, variant: 'error' });
    },
    [onSaved, showToast]
  );

  const change = useCallback(
    (patch: Partial<LogFormValues>) => {
      setValues((current) => changeLogForm(current, patch, categoryOf));
      setErrors((current) => withoutErrorsOf(current, patch));
    },
    [categoryOf]
  );

  const submit = useCallback(async () => {
    if (savingRef.current || isBlocked) return;
    let currentValues = values;
    if (
      values.scope === LOG_SCOPES.crops &&
      values.cropKey &&
      resolveCropSetPlants
    ) {
      const plantInstanceIds = resolveCropSetPlants(
        values.cropKey,
        values.bedId,
        values.date
      );
      currentValues = { ...values, plantInstanceIds };
      setValues(currentValues);
    }
    const crop =
      currentValues.scope === LOG_SCOPES.instance
        ? cropsById.get(currentValues.plantInstanceId)
        : undefined;
    const found = validateLogForm(currentValues, {
      today,
      lastKnownDay: crop?.lastKnownDay,
      cropsById
    });
    setErrors(found);
    if (Object.keys(found).length > 0) {
      setFocusRequest((count) => count + 1);
      return;
    }
    savingRef.current = true;
    setIsSaving(true);
    try {
      onBeforeSave?.();
      const attempt = await saveLogEntry(
        buildLogRequest(currentValues, entryId),
        { record, verify },
        unconfirmedRef.current
      );
      unconfirmedRef.current = attempt.isUnconfirmed;
      apply(effectOfSave(attempt.result));
    } finally {
      savingRef.current = false;
      setIsSaving(false);
    }
  }, [
    values,
    cropsById,
    today,
    record,
    verify,
    entryId,
    apply,
    onBeforeSave,
    isBlocked,
    resolveCropSetPlants
  ]);

  return { values, errors, isSaving, focusRequest, change, submit };
}
