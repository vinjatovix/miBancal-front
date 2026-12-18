import { useMemo, type JSX } from 'react';

import { bedFootprint } from '../../../shared/utils/bedShape/bedShapeGeometry';
import type { BedPlacement } from '../../../shared/utils/bedShape/bedShapeTypes';
import { footprintAabb } from '../../../shared/utils/bedShape/footprintOverlap';
import BedActionsMenu from './BedActionsMenu';
import type { BedAction } from './bedActionItems';
import { projectLayoutBox } from './utils/layoutScreenProjection';

export interface LayoutSelectionActionsMenuProps {
  readonly placement: BedPlacement;
  readonly itemName: string;
  readonly actions: readonly BedAction[];
  readonly triggerLabel?: string;
  readonly viewBox: string;
  readonly container: { readonly width: number; readonly height: number };
  readonly zoom: number;
  readonly panX: number;
  readonly panY: number;
  readonly disabled?: boolean;
}

export default function LayoutSelectionActionsMenu({
  placement,
  itemName,
  actions,
  triggerLabel,
  viewBox,
  container,
  zoom,
  panX,
  panY,
  disabled
}: LayoutSelectionActionsMenuProps): JSX.Element {
  const box = useMemo(
    () =>
      projectLayoutBox(footprintAabb(bedFootprint(placement)), {
        viewBox,
        size: container,
        zoom,
        panX,
        panY
      }),
    [placement, viewBox, container, zoom, panX, panY]
  );
  return (
    <BedActionsMenu
      itemName={itemName}
      actions={actions}
      triggerLabel={triggerLabel}
      bedBox={box}
      container={container}
      disabled={disabled}
    />
  );
}
