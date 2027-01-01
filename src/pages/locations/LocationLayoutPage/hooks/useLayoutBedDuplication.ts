import { t } from '../../../../i18n/core/t';
import type { ResolvedBed } from '../../../../components/beds/layout/utils/layoutTypes';
import type { LocationLayoutResponse } from '../../../../types/Location/LocationLayout';
import { isPlanLocked } from './interaction/planSaving';
import { duplicationBlockedKey } from './bedDuplicationBlock';
import {
  useBedDuplication,
  type UseBedDuplicationReturn
} from './useBedDuplication';
import type { LayoutEditor } from './useLayoutEditor';
import type { useLayoutPlantPlacement } from './useLayoutPlantPlacement';

export interface UseLayoutBedDuplicationParams {
  readonly locationId: string;
  readonly layout: LocationLayoutResponse;
  readonly editor: LayoutEditor;
  readonly placement: ReturnType<typeof useLayoutPlantPlacement>;
  readonly selectedBed: ResolvedBed | undefined;
  readonly onFitToView: (bedIds: readonly string[]) => void;
}

export interface LayoutBedDuplication {
  readonly duplication: UseBedDuplicationReturn;
  readonly blockedReason: string | undefined;
  readonly isRunning: boolean;
  readonly onDuplicate: (() => void) | undefined;
}

export function useLayoutBedDuplication({
  locationId,
  layout,
  editor,
  placement,
  selectedBed,
  onFitToView
}: UseLayoutBedDuplicationParams): LayoutBedDuplication {
  const blockedKey = selectedBed
    ? duplicationBlockedKey({
        hasPositionChanges: editor.dirty,
        hasPlantingChanges: placement.hasChanges,
        isSaving: isPlanLocked(placement.interaction.state),
        shapeKind: selectedBed.shape.kind,
        isPlaced: layout.placedBeds.some((bed) => bed.id === selectedBed.id)
      })
    : null;
  const blockedReason = blockedKey ? t(blockedKey) : undefined;

  const duplication = useBedDuplication({
    locationId,
    layout,
    blockedReason,
    onFitToView,
    viewBox: editor.viewBox
  });

  const selectedId = selectedBed?.id;
  const onDuplicate =
    editor.mode === 'position' && selectedId
      ? () => duplication.open(selectedId)
      : undefined;

  return {
    duplication,
    blockedReason,
    isRunning: duplication.phase === 'running',
    onDuplicate
  };
}
