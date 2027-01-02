import type { JSX } from 'react';

import './plantNumberNode.css';

export interface PlantNumberTextProps {
  readonly value: number;
  readonly uprightRotation: number;
  readonly fontSizeCm: number;
  readonly isStruck?: boolean;
}

const STRIKE_HALF_WIDTH = 0.6;
const STRIKE_HALF_HEIGHT = 0.4;

export default function PlantNumberText({
  value,
  uprightRotation,
  fontSizeCm,
  isStruck = false
}: PlantNumberTextProps): JSX.Element {
  return (
    <g
      className="plant-number-node__number"
      transform={`rotate(${uprightRotation})`}
      aria-hidden="true"
    >
      <text
        x={0}
        y={0}
        fontSize={fontSizeCm}
        textAnchor="middle"
        dominantBaseline="central"
      >
        {value}
      </text>
      {isStruck && (
        <line
          className="plant-number-node__strike"
          x1={-fontSizeCm * STRIKE_HALF_WIDTH}
          y1={fontSizeCm * STRIKE_HALF_HEIGHT}
          x2={fontSizeCm * STRIKE_HALF_WIDTH}
          y2={-fontSizeCm * STRIKE_HALF_HEIGHT}
        />
      )}
    </g>
  );
}
