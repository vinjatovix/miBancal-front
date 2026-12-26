import {
  bedActions as buildBedActions,
  type BedAction
} from '../../../../components/beds/layout/bedActionItems';
import { canRotateBed } from '../../../../components/beds/layout/utils/layoutBedPresentation';
import {
  LAYOUT_MODES,
  type ResolvedBed
} from '../../../../components/beds/layout/utils/layoutTypes';
import type { LayoutEditor } from './useLayoutEditor';
import type { useLocationBedActions } from './useLocationBedActions';

export interface SelectedBedActionSources {
  readonly editor: Pick<
    LayoutEditor,
    'mode' | 'rotateBedBy' | 'unplaceSelected'
  >;
  readonly bedActions: Pick<
    ReturnType<typeof useLocationBedActions>,
    'setIsEditOpen' | 'setIsDeleteOpen'
  >;
  readonly selectedBed: ResolvedBed | undefined;
  readonly onViewAnomalies?: () => void;
  readonly onDuplicateBed?: () => void;
  readonly duplicateDisabledReason?: string;
}

export function selectedBedActions({
  editor,
  bedActions,
  selectedBed,
  onViewAnomalies,
  onDuplicateBed,
  duplicateDisabledReason
}: SelectedBedActionSources): readonly BedAction[] {
  if (!selectedBed) return [];
  if (editor.mode !== LAYOUT_MODES.position) {
    return buildBedActions({ onViewAnomalies });
  }
  return buildBedActions({
    onRotate: canRotateBed(selectedBed)
      ? () => editor.rotateBedBy(selectedBed.id, 90)
      : undefined,
    onUnplace: editor.unplaceSelected,
    onEdit: () => bedActions.setIsEditOpen(true),
    onDelete: () => bedActions.setIsDeleteOpen(true),
    onDuplicateBed,
    duplicateBedDisabledReason: duplicateDisabledReason,
    onViewAnomalies
  });
}
