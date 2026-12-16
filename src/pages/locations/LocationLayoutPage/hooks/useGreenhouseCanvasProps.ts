import { useMemo } from 'react';

import type { BedAction } from '../../../../components/beds/layout/bedActionItems';
import {
  greenhouseActions,
  greenhouseWriteBlockedReason
} from '../../../../components/beds/layout/greenhouseActionItems';
import type { GreenhouseLayerHandlers } from '../../../../components/beds/layout/LayoutGreenhouseLayer';
import type { Point } from '../../../../components/beds/layout/utils/layoutGeometry';
import type { LayoutEditor } from './useLayoutEditor';

export interface GreenhouseCanvasProps {
  readonly greenhouseHandlers: GreenhouseLayerHandlers;
  readonly onSurfaceTap: (global: Point) => void;
  readonly greenhouseActions: readonly BedAction[] | undefined;
}

export function useGreenhouseCanvasProps(
  editor: LayoutEditor
): GreenhouseCanvasProps {
  const { greenhouse, selectGreenhouse, selectedGreenhouseId } = editor;
  const { dirty, saving } = editor;

  const greenhouseHandlers = useMemo<GreenhouseLayerHandlers>(
    () => ({
      onSelect: selectGreenhouse,
      onRotate: (id, delta) => greenhouse.rotate(delta, id),
      onDragStart: (id) => greenhouse.startDrag(id),
      onDragMove: greenhouse.dragTo,
      onDragEnd: greenhouse.endDrag
    }),
    [greenhouse, selectGreenhouse]
  );

  const actions = useMemo(
    () =>
      selectedGreenhouseId
        ? greenhouseActions({
            placed: true,
            writeDisabledReason: greenhouseWriteBlockedReason(dirty, saving),
            onRotate: () => greenhouse.rotate(90),
            onUnplace: greenhouse.unplace
          })
        : undefined,
    [selectedGreenhouseId, dirty, saving, greenhouse]
  );

  return {
    greenhouseHandlers,
    onSurfaceTap: greenhouse.surfaceTap,
    greenhouseActions: actions
  };
}
