import { useCallback, useState } from 'react';

import type { GreenhouseFormValues } from '../../../../components/beds/layout/GreenhouseDialog/greenhouseForm';
import type { ResolvedGreenhouse } from '../../../../components/beds/layout/utils/layoutTypes';
import type { ViewportCoordinates } from '../../../../components/beds/layout/utils/viewportTransition';
import { visibleViewBox } from '../../../../components/beds/layout/utils/visibleViewBox';
import { t } from '../../../../i18n/core/t';
import { useToastActions } from '../../../../shared/toast/useToast';
import { findGreenhousePlacement } from '../../../../shared/utils/greenhouse/findGreenhousePlacement';
import type { LayoutBed } from '../../../../shared/utils/greenhouse/layoutRules';
import type { GreenhouseField } from './greenhouseWriteOutcome';
import type { NameOf } from './layoutConflictMessages';
import type { LayoutEditor } from './useLayoutEditor';
import { useFrameWhenPlaced } from './useFrameWhenPlaced';
import { useGreenhouseMutations } from './useGreenhouseMutations';

export interface UseGreenhouseCreationParams {
  readonly locationId: string;
  readonly viewBox: string;
  readonly placedBeds: readonly LayoutBed[];
  readonly placedGreenhouses: readonly ResolvedGreenhouse[];
  readonly nameOf: NameOf;
  readonly selectGreenhouse: (id: string) => void;
  readonly onFitToView: (ids: readonly string[]) => void;
}

export interface GreenhouseCreation {
  readonly isOpen: boolean;
  readonly error: string | null;
  readonly invalidFields: readonly GreenhouseField[];
  readonly submitting: boolean;
  readonly open: () => void;
  readonly close: () => void;
  readonly submit: (values: GreenhouseFormValues, requestId: string) => void;
}

export function useGreenhouseCreation({
  locationId,
  viewBox,
  placedBeds,
  placedGreenhouses,
  nameOf,
  selectGreenhouse,
  onFitToView
}: UseGreenhouseCreationParams): GreenhouseCreation {
  const toast = useToastActions();
  const mutations = useGreenhouseMutations({ locationId, nameOf });
  const [isOpen, setIsOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [invalidFields, setInvalidFields] = useState<
    readonly GreenhouseField[]
  >([]);
  const scheduleFit = useFrameWhenPlaced(
    placedGreenhouses,
    viewBox,
    onFitToView
  );

  const reset = useCallback((open: boolean) => {
    setIsOpen(open);
    setError(null);
    setInvalidFields([]);
  }, []);

  const announce = useCallback(
    (id: string, values: GreenhouseFormValues, placed: boolean) => {
      if (!placed) {
        toast.showToast({
          message: t('bed.layout.greenhouse.created_unplaced', {
            name: values.name
          }),
          variant: 'warning'
        });
        return;
      }
      toast.showSuccessToast(
        t('bed.layout.greenhouse.created', { name: values.name })
      );
      selectGreenhouse(id);
    },
    [toast, selectGreenhouse]
  );

  const submit = useCallback(
    async (values: GreenhouseFormValues, requestId: string) => {
      const position = findGreenhousePlacement({
        ...values,
        visibleViewBox: viewBox,
        beds: placedBeds,
        greenhouses: placedGreenhouses
      });
      setError(null);
      setInvalidFields([]);
      const outcome = await mutations.create({
        id: requestId,
        ...values,
        position,
        rotation: 0
      });
      if (outcome.kind === 'rule' || outcome.kind === 'network') {
        setError(outcome.message);
        return;
      }
      if (outcome.kind === 'failed') return setError(outcome.message);
      if (outcome.kind === 'invalid') return setInvalidFields(outcome.fields);
      reset(false);
      if (outcome.kind !== 'done') return;
      announce(requestId, values, position !== null);
      if (position) scheduleFit(requestId);
    },
    [
      viewBox,
      placedBeds,
      placedGreenhouses,
      mutations,
      reset,
      announce,
      scheduleFit
    ]
  );

  return {
    isOpen,
    error,
    invalidFields,
    submitting: mutations.pending,
    open: useCallback(() => reset(true), [reset]),
    close: useCallback(() => reset(false), [reset]),
    submit: (values, requestId) => void submit(values, requestId)
  };
}

export interface EditorGreenhouseCreation extends GreenhouseCreation {
  readonly place: (id: string) => void;
}

export function useEditorGreenhouseCreation(
  locationId: string,
  editor: LayoutEditor,
  viewport: ViewportCoordinates,
  onFitToView: (ids: readonly string[]) => void
): EditorGreenhouseCreation {
  const visible = visibleViewBox(editor.viewBox, viewport);
  const creation = useGreenhouseCreation({
    locationId,
    viewBox: visible,
    placedBeds: editor.placedBeds,
    placedGreenhouses: editor.placedGreenhouses,
    nameOf: editor.nameOf,
    selectGreenhouse: editor.selectGreenhouse,
    onFitToView
  });
  const frame = useFrameWhenPlaced(
    editor.placedGreenhouses,
    visible,
    onFitToView
  );
  const { place } = editor.greenhouse;
  const placeVisible = useCallback(
    (id: string) => {
      place(id, visible);
      frame(id);
    },
    [place, visible, frame]
  );
  return { ...creation, place: placeVisible };
}
