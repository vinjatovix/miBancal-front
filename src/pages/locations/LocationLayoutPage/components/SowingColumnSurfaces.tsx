import type { JSX } from 'react';

import { SOWING_HOLE_BAR_VARIANTS } from '../../../../components/beds/layout/sowingHoleBarVariants';
import type { SowingSurfaces } from '../hooks/sowingSurfaces';
import type { useLayoutPlantPlacement } from '../hooks/useLayoutPlantPlacement';
import type { LayoutViewSurfaces } from '../hooks/useLayoutViewSurfaces';
import SowingHoleBarContainer from './SowingHoleBarContainer';
import SowingHolePanelContainer from './SowingHolePanelContainer';
import UnplacedCropsPanelContainer from './UnplacedCropsPanelContainer';

export interface SowingColumnSurfacesProps {
  readonly surfaces: SowingSurfaces;
  readonly placement: ReturnType<typeof useLayoutPlantPlacement>;
  readonly viewSurfaces?: LayoutViewSurfaces;
}

function SowingToolSurface({
  surfaces,
  placement,
  viewSurfaces
}: SowingColumnSurfacesProps): JSX.Element | null {
  if (surfaces.holeCard) {
    return (
      <SowingHolePanelContainer
        placement={placement}
        transplant={viewSurfaces?.transplant}
      />
    );
  }
  if (surfaces.sowingControls) {
    return (
      <SowingHoleBarContainer
        placement={placement}
        variant={SOWING_HOLE_BAR_VARIANTS.column}
      />
    );
  }
  return null;
}

export default function SowingColumnSurfaces(
  props: SowingColumnSurfacesProps
): JSX.Element {
  const { placement, viewSurfaces } = props;
  return (
    <>
      <SowingToolSurface {...props} />
      {viewSurfaces && (
        <UnplacedCropsPanelContainer
          placement={placement}
          surfaces={viewSurfaces}
        />
      )}
    </>
  );
}
