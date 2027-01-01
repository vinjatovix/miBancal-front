import { useMemo } from 'react';

import type { BedAction } from '../../../../components/beds/layout/bedActionItems';
import {
  greenhouseActions,
  greenhouseWriteBlockedReason
} from '../../../../components/beds/layout/greenhouseActionItems';
import type { GreenhouseLayerHandlers } from '../../../../components/beds/layout/LayoutGreenhouseLayer';
import type { Point } from '../../../../components/beds/layout/utils/layoutGeometry';
import type { GreenhouseManagement } from './useGreenhouseManagement';
import type { LayoutEditor } from './useLayoutEditor';

export type GreenhouseDialogOpeners = Pick<
  GreenhouseManagement,
  'openEdit' | 'openDelete'
>;

export interface GreenhouseCanvasProps {
  readonly greenhouseHandlers: GreenhouseLayerHandlers;
  readonly onSurfaceTap: (global: Point) => void;
  readonly greenhouseActions: readonly BedAction[] | undefined;
}

export function useGreenhouseCanvasProps(
  editor: LayoutEditor,
  isLocked: boolean,
  dialogs?: GreenhouseDialogOpeners
): GreenhouseCanvasProps {
  const { greenhouse, selectGreenhouse, selectedGreenhouseId } = editor;
  const { dirty } = editor;
  const openEdit = dialogs?.openEdit;
  const openDelete = dialogs?.openDelete;

  const greenhouseHandlers = useMemo<GreenhouseLayerHandlers>(
    () => ({
      onSelect: selectGreenhouse,
      onRotate: (id, delta) => greenhouse.rotate(delta, id),
      onDragStart: (id) => greenhouse.startDrag(id),
      onDragMove: greenhouse.dragTo,
      onDragEnd: greenhouse.endDrag,
      arePressesLocked: isLocked
    }),
    [greenhouse, selectGreenhouse, isLocked]
  );

  const actions = useMemo(
    () =>
      selectedGreenhouseId
        ? greenhouseActions({
            placed: true,
            writeDisabledReason: greenhouseWriteBlockedReason(dirty, isLocked),
            onEdit: openEdit && (() => openEdit(selectedGreenhouseId)),
            onRotate: () => greenhouse.rotate(90),
            onUnplace: greenhouse.unplace,
            onDelete: openDelete && (() => openDelete(selectedGreenhouseId))
          })
        : undefined,
    [selectedGreenhouseId, dirty, isLocked, greenhouse, openEdit, openDelete]
  );

  return {
    greenhouseHandlers,
    onSurfaceTap: greenhouse.surfaceTap,
    greenhouseActions: actions
  };
}
