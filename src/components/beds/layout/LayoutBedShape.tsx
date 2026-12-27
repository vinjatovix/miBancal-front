import type { JSX } from 'react';

import { geometryForShape } from '../../../shared/utils/bedShape/bedShapeGeometry';
import type { BedOutline } from '../../../shared/utils/bedShape/bedShapeTypes';
import { layoutBedTransform } from './utils/layoutBedPresentation';
import type { ResolvedBed } from './utils/layoutTypes';

export interface LayoutBedShapeProps {
  readonly bed: ResolvedBed;
}

interface OutlineElementProps {
  readonly outline: BedOutline;
  readonly className: string;
}

export function OutlineElement({
  outline,
  className
}: OutlineElementProps): JSX.Element {
  if (outline.type === 'circle') {
    return (
      <circle
        className={className}
        cx={outline.cx}
        cy={outline.cy}
        r={outline.r}
      />
    );
  }
  return (
    <polygon
      className={className}
      points={outline.points.map((point) => `${point.x},${point.y}`).join(' ')}
    />
  );
}

export default function LayoutBedShape({
  bed
}: LayoutBedShapeProps): JSX.Element {
  const outline = geometryForShape(bed.shape).outline(bed);
  return (
    <g transform={layoutBedTransform(bed)}>
      <OutlineElement
        outline={outline}
        className="location-layout-canvas__bed-hit"
      />
      <OutlineElement
        outline={outline}
        className="location-layout-canvas__rect"
      />
    </g>
  );
}
