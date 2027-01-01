import type { JSX } from 'react';

import GreenhouseName from './GreenhouseName';
import { greenhouseTransform } from './utils/greenhouseTransform';
import type { ResolvedGreenhouse } from './utils/layoutTypes';

interface LayoutGreenhouseNamesProps {
  readonly greenhouses: readonly ResolvedGreenhouse[];
}

export default function LayoutGreenhouseNames({
  greenhouses
}: LayoutGreenhouseNamesProps): JSX.Element {
  return (
    <g aria-hidden="true" pointerEvents="none">
      {greenhouses.map((greenhouse) => (
        <g key={greenhouse.id} transform={greenhouseTransform(greenhouse)}>
          <GreenhouseName greenhouse={greenhouse} />
        </g>
      ))}
    </g>
  );
}
