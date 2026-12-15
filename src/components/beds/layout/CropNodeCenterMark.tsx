import type { JSX } from 'react';

import type { CropGrowthStatusView } from '../../../types/PlantInstance/plantPlacementTypes';

const MARK_RADIUS = 2.5;

export interface CropNodeCenterMarkProps {
  readonly block: string;
  readonly status: CropGrowthStatusView;
}

export default function CropNodeCenterMark({
  block,
  status
}: CropNodeCenterMarkProps): JSX.Element {
  if (status === 'harvested') {
    return (
      <circle
        className={`${block}__harvested-mark`}
        cx={0}
        cy={0}
        r={MARK_RADIUS}
        aria-hidden="true"
      />
    );
  }
  if (status === 'dead') {
    return (
      <g className={`${block}__dead-mark`} aria-hidden="true">
        <line
          x1={-MARK_RADIUS}
          y1={-MARK_RADIUS}
          x2={MARK_RADIUS}
          y2={MARK_RADIUS}
        />
        <line
          x1={-MARK_RADIUS}
          y1={MARK_RADIUS}
          x2={MARK_RADIUS}
          y2={-MARK_RADIUS}
        />
      </g>
    );
  }
  return (
    <circle className={`${block}__center`} cx={0} cy={0} r={MARK_RADIUS} />
  );
}
