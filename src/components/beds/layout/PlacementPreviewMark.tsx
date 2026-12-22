import type { JSX } from 'react';

import type { Coordinates } from '../../../types/PlantInstance/PlantInstance';

export interface PlacementPreviewMarkProps {
  readonly local: Coordinates;
  readonly vitalRadius: number;
  readonly hasCollision: boolean;
  readonly isOutOfBounds: boolean;
  readonly showsRadius: boolean;
  readonly title?: string;
}

const MIN_RADIUS = 1;
const CENTER_RADIUS = 2.5;

function previewClassName(hasCollision: boolean, isOutOfBounds: boolean) {
  return [
    'location-placement-layer__preview',
    hasCollision ? 'location-placement-layer__preview--collision' : '',
    isOutOfBounds ? 'location-placement-layer__preview--out' : ''
  ]
    .filter(Boolean)
    .join(' ');
}

export default function PlacementPreviewMark({
  local,
  vitalRadius,
  hasCollision,
  isOutOfBounds,
  showsRadius,
  title
}: PlacementPreviewMarkProps): JSX.Element {
  return (
    <g
      className={previewClassName(hasCollision, isOutOfBounds)}
      transform={`translate(${local.x} ${local.y})`}
      pointerEvents="none"
    >
      {title !== undefined && <title>{title}</title>}
      {showsRadius && (
        <circle
          className="location-placement-layer__radius"
          cx={0}
          cy={0}
          r={Math.max(vitalRadius, MIN_RADIUS)}
        />
      )}
      <circle
        className="location-placement-layer__center"
        cx={0}
        cy={0}
        r={CENTER_RADIUS}
      />
    </g>
  );
}
