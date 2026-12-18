import type { JSX } from 'react';

import type { SowingSurfaces } from '../hooks/sowingSurfaces';
import type { useLayoutPlantPlacement } from '../hooks/useLayoutPlantPlacement';
import SowingHoleBarContainer from './SowingHoleBarContainer';
import SowingHolePanelContainer from './SowingHolePanelContainer';

export interface SowingColumnSurfacesProps {
  readonly surfaces: SowingSurfaces;
  readonly placement: ReturnType<typeof useLayoutPlantPlacement>;
}

export default function SowingColumnSurfaces({
  surfaces,
  placement
}: SowingColumnSurfacesProps): JSX.Element | null {
  if (surfaces.holeCard) {
    return <SowingHolePanelContainer placement={placement} />;
  }
  if (surfaces.sowingControls) {
    return <SowingHoleBarContainer placement={placement} variant="column" />;
  }
  return null;
}
