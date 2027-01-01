import { useId, type JSX } from 'react';

import type { ResolvedGreenhouse } from './utils/layoutTypes';

const LABEL_INSET_CM = 10;

interface GreenhouseNameProps {
  readonly greenhouse: ResolvedGreenhouse;
}

export default function GreenhouseName({
  greenhouse
}: GreenhouseNameProps): JSX.Element {
  const clipId = useId();

  return (
    <>
      <clipPath id={clipId} clipPathUnits="userSpaceOnUse">
        <rect
          x={LABEL_INSET_CM}
          y={0}
          width={Math.max(0, greenhouse.width - 2 * LABEL_INSET_CM)}
          height={greenhouse.height}
        />
      </clipPath>
      <text
        className="layout-greenhouse__name"
        x={LABEL_INSET_CM}
        y={LABEL_INSET_CM}
        dominantBaseline="hanging"
        clipPath={`url(#${clipId})`}
      >
        {greenhouse.name}
      </text>
    </>
  );
}
