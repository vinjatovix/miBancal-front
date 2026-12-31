import type { JSX } from 'react';

import type { CropGrowthStatusView } from '../../../types/PlantInstance/plantPlacementTypes';

const MARK_RADIUS = 2.5;
const RING_RADIUS = 2.8;

export interface CropNodeCenterMarkProps {
  readonly block: string;
  readonly status: CropGrowthStatusView;
  readonly isPlanned: boolean;
}

export default function CropNodeCenterMark({
  block,
  status,
  isPlanned
}: CropNodeCenterMarkProps): JSX.Element {
  if (isPlanned) {
    return (
      <circle
        className="planned-crop-node__mark"
        cx={0}
        cy={0}
        r={RING_RADIUS}
        aria-hidden="true"
      />
    );
  }
  if (status === 'harvested') {
    return (
      <circle
        className={`${block}__harvested-mark`}
        cx={0}
        cy={0}
        r={RING_RADIUS}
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
