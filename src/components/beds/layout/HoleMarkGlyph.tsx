import type { JSX } from 'react';

import {
  HOLE_MARK_COUNT_FONT_CM,
  HOLE_MARK_RADIUS_CM,
  isHoleCountVisible
} from '../../../shared/utils/sowingHole/holeMarks';
import type { Coordinates } from '../../../types/PlantInstance/PlantInstance';

import PlantNumberText from './PlantNumberText';
import { holeNumberSizes, type PlantNumberDrawing } from './utils/plantMarks';

import './holeMarkNode.css';

export interface HoleMarkGlyphProps {
  readonly count: number;
  readonly pxPerCm: number;
  readonly plantNumber?: PlantNumberDrawing;
  readonly hitPolygon: readonly Coordinates[];
}

export default function HoleMarkGlyph({
  count,
  pxPerCm,
  plantNumber,
  hitPolygon
}: HoleMarkGlyphProps): JSX.Element {
  const sizes = holeNumberSizes(HOLE_MARK_RADIUS_CM, pxPerCm);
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
      {plantNumber && sizes && (
        <g transform={`rotate(${plantNumber.uprightRotation})`}>
          <g transform={`translate(0 ${sizes.numberOffsetCm})`}>
            <PlantNumberText
              value={plantNumber.value}
              uprightRotation={0}
              fontSizeCm={sizes.numberFontCm}
            />
          </g>
          <text
            className="hole-mark-node__count"
            x={0}
            y={sizes.seedsOffsetCm}
            fontSize={sizes.seedsFontCm}
            textAnchor="middle"
            dominantBaseline="central"
          >
            {`×${count}`}
          </text>
        </g>
      )}
      {!plantNumber && isHoleCountVisible(pxPerCm) && (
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
