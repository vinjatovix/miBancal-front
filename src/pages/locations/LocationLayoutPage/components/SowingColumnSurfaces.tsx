import type { JSX } from 'react';

import SowingPlantBlock from '../../../../components/beds/layout/SowingPlantBlock';
import { SOWING_HOLE_BAR_VARIANTS } from '../../../../components/beds/layout/sowingHoleBarVariants';
import type { SowingSurfaces } from '../hooks/sowingSurfaces';
import type { useLayoutPlantPlacement } from '../hooks/useLayoutPlantPlacement';
import type { LayoutViewSurfaces } from '../hooks/useLayoutViewSurfaces';
import SowingDayField from './SowingDayField';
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
  if (surfaces.holeCard && placement.holeSelection) {
    return (
      <SowingHolePanelContainer
        placement={placement}
        transplant={viewSurfaces?.transplant}
      />
    );
  }
  if (surfaces.sowingDay) {
    return (
      <SowingPlantBlock
        plantName={placement.activePlantName ?? ''}
        dayField={<SowingDayField day={placement.sowingDay} />}
      >
        {surfaces.sowingControls && (
          <SowingHoleBarContainer
            placement={placement}
            variant={SOWING_HOLE_BAR_VARIANTS.column}
          />
        )}
      </SowingPlantBlock>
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
