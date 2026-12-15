import type { JSX } from 'react';

import {
  HOLE_MARK_COUNT_FONT_CM,
  HOLE_MARK_RADIUS_CM,
  isHoleCountVisible
} from '../../../shared/utils/sowingHole/holeMarks';
import type { Coordinates } from '../../../types/PlantInstance/PlantInstance';

import './holeMarkNode.css';

export interface HoleMarkGlyphProps {
  readonly count: number;
  readonly pxPerCm: number;
  readonly hitPolygon: readonly Coordinates[];
}

export default function HoleMarkGlyph({
  count,
  pxPerCm,
  hitPolygon
}: HoleMarkGlyphProps): JSX.Element {
  return (
    <>
      <polygon
        className="hole-mark-node__hit"
        points={hitPolygon.map((point) => `${point.x},${point.y}`).join(' ')}
      />
      <circle
        className="hole-mark-node__circle"
        cx={0}
        cy={0}
        r={HOLE_MARK_RADIUS_CM}
      />
      {isHoleCountVisible(pxPerCm) && (
        <text
          className="hole-mark-node__count"
          x={0}
          y={0}
          fontSize={HOLE_MARK_COUNT_FONT_CM}
          textAnchor="middle"
          dominantBaseline="central"
        >
          {count}
        </text>
      )}
    </>
  );
}
