import { useCallback, useMemo, useState } from 'react';

import type { GreenhouseRulesValidator } from '../../../../components/beds/layout/GreenhouseForm/GreenhouseForm';
import type { GreenhouseFormValues } from '../../../../components/beds/layout/GreenhouseForm/greenhouseFormValidation';
import { t } from '../../../../i18n/core/t';
import { useToastActions } from '../../../../shared/toast/useToast';
import { capturedBeds } from '../../../../shared/utils/greenhouse/carryBeds';
import {
  resizeViolation,
  type ResizeViolation
} from '../../../../shared/utils/greenhouse/resizeViolations';
import type { GreenhouseSummary } from '../../../../types/Greenhouse/Greenhouse';
import type { LocationLayoutResponse } from '../../../../types/Location/LocationLayout';
import type {
  GreenhouseField,
  GreenhouseWriteOutcome
} from './greenhouseWriteOutcome';
import type { LayoutEditor } from './useLayoutEditor';
import { useGreenhouseMutations } from './useGreenhouseMutations';

type Request = { readonly kind: 'edit' | 'delete'; readonly id: string };

export interface GreenhouseManagement {
  readonly openEdit: (id: string) => void;
  readonly openDelete: (id: string) => void;
  readonly editing: GreenhouseSummary | null;
  readonly deleting: GreenhouseSummary | null;
  readonly deletingBedCount: number;
  readonly error: string | null;
  readonly invalidFields: readonly GreenhouseField[];
  readonly submitting: boolean;
  readonly validateRules: GreenhouseRulesValidator;
  readonly submitEdit: (values: GreenhouseFormValues) => void;
  readonly confirmDelete: () => void;
  readonly close: () => void;
}

function resizeViolationMessage(violation: ResizeViolation): string {
  return violation.kind === 'wallCrossing'
    ? t('bed.layout.greenhouse.form.boundary_error', {
        name: violation.bedName
      })
    : t('bed.layout.greenhouse.form.overlap_error', {
        name: violation.greenhouseName
      });
}

function bedCountInside(
  greenhouse: GreenhouseSummary | null,
  layout: LocationLayoutResponse
): number {
  const position = greenhouse?.position;
  if (!greenhouse || !position) return 0;
  return capturedBeds({ ...greenhouse, position }, layout.placedBeds).length;
}

type KeptOutcome = Extract<
  GreenhouseWriteOutcome,
  { readonly kind: 'invalid' | 'rule' | 'network' | 'failed' }
>;

function keepsDialogOpen(
  outcome: GreenhouseWriteOutcome
): outcome is KeptOutcome {
  return (
    outcome.kind === 'invalid' ||
    outcome.kind === 'rule' ||
    outcome.kind === 'network' ||
    outcome.kind === 'failed'
  );
}

export function useGreenhouseManagement(
  locationId: string,
  layout: LocationLayoutResponse,
  editor: Pick<LayoutEditor, 'nameOf'>,
  isLocked: () => boolean
): GreenhouseManagement {
  const toast = useToastActions();
  const mutations = useGreenhouseMutations({
    locationId,
    nameOf: editor.nameOf
  });
  const [request, setRequest] = useState<Request | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [invalidFields, setInvalidFields] = useState<
    readonly GreenhouseField[]
  >([]);

  const target = useMemo(
    () => layout.greenhouses.find((item) => item.id === request?.id) ?? null,
    [layout, request]
  );
  const editing = request?.kind === 'edit' ? target : null;
  const deleting = request?.kind === 'delete' ? target : null;

  const open = useCallback(
    (kind: Request['kind'], id: string) => {
      if (isLocked()) return;
      setError(null);
      setInvalidFields([]);
      setRequest({ kind, id });
    },
    [isLocked]
  );

  const close = useCallback(() => setRequest(null), []);

  const settle = useCallback(
    (outcome: GreenhouseWriteOutcome) => {
      if (!keepsDialogOpen(outcome)) {
        close();
        return;
      }
      if (outcome.kind === 'invalid') setInvalidFields(outcome.fields);
      else setError(outcome.message);
    },
    [close]
  );

  const submitEdit = useCallback(
    (values: GreenhouseFormValues) => {
      if (!editing) return;
      setError(null);
      setInvalidFields([]);
      void mutations.update(editing, values).then(settle);
    },
    [editing, mutations, settle]
  );

  const confirmDelete = useCallback(() => {
    if (!deleting) return;
    void mutations.remove(deleting).then((outcome) => {
      if (
        outcome.kind === 'rule' ||
        outcome.kind === 'network' ||
        outcome.kind === 'failed'
      ) {
        toast.showToast({ message: outcome.message, variant: 'error' });
        return;
      }
      close();
    });
  }, [deleting, mutations, toast, close]);

  const validateRules = useCallback<GreenhouseRulesValidator>(
    (size) => {
      const violation = editing ? resizeViolation(editing, size, layout) : null;
      return violation ? resizeViolationMessage(violation) : null;
    },
    [editing, layout]
  );

  return {
    openEdit: useCallback((id: string) => open('edit', id), [open]),
    openDelete: useCallback((id: string) => open('delete', id), [open]),
    editing,
    deleting,
    deletingBedCount: bedCountInside(deleting, layout),
    error,
    invalidFields,
    submitting: mutations.pending,
    validateRules,
    submitEdit,
    confirmDelete,
    close
  };
}
