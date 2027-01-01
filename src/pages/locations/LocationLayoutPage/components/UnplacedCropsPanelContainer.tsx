import type { JSX } from 'react';

import UnplacedCropsPanel from '../../../../components/beds/layout/UnplacedCropsPanel';
import { isCropSelectLocked } from '../hooks/interaction/interactionView';
import { withoutIds } from '../hooks/interaction/sowingWork';
import type { LayoutViewSurfaces } from '../hooks/useLayoutViewSurfaces';
import type { useLayoutPlantPlacement } from '../hooks/useLayoutPlantPlacement';

export interface UnplacedCropsPanelContainerProps {
  readonly placement: ReturnType<typeof useLayoutPlantPlacement>;
  readonly surfaces: LayoutViewSurfaces;
  readonly isTitleHidden?: boolean;
  readonly showsHint?: boolean;
}

export default function UnplacedCropsPanelContainer({
  placement,
  surfaces,
  isTitleHidden,
  showsHint = surfaces.unplacedStroke.isActive
}: UnplacedCropsPanelContainerProps): JSX.Element | null {
  const { selectedCropIds, interaction } = placement;
  const toggle = (bedId: string, cropIds: readonly string[]): void => {
    if (cropIds.every((id) => selectedCropIds.has(id))) {
      placement.selectCropIds(withoutIds(selectedCropIds, new Set(cropIds)));
      return;
    }
    placement.markUnplaced(bedId, cropIds);
  };

  return (
    <UnplacedCropsPanel
      groups={surfaces.unplacedGroups}
      selectedIds={selectedCropIds}
      onToggle={toggle}
      selectDisabled={isCropSelectLocked(interaction.state)}
      showsHint={showsHint}
      isTitleHidden={isTitleHidden}
    />
  );
}
