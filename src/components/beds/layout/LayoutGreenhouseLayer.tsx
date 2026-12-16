import type { JSX } from 'react';

import { t } from '../../../i18n/core/t';
import { greenhouseFootprint } from '../../../shared/utils/greenhouse/greenhousePlacement';
import type { ResolvedGreenhouse } from './utils/layoutTypes';

import './layoutGreenhouseLayer.css';

const LABEL_INSET_CM = 10;

export interface LayoutGreenhouseLayerProps {
  readonly greenhouses: readonly ResolvedGreenhouse[];
  readonly interactive: boolean;
  readonly selectedId: string | null;
  readonly conflictingIds: readonly string[];
}

function outlinePoints(greenhouse: ResolvedGreenhouse): string {
  return greenhouseFootprint(greenhouse)
    .vertices.map((vertex) => `${vertex.x},${vertex.y}`)
    .join(' ');
}

function greenhouseClass(selected: boolean, conflict: boolean): string {
  return [
    'layout-greenhouse',
    selected ? 'layout-greenhouse--selected' : '',
    conflict ? 'layout-greenhouse--conflict' : ''
  ]
    .filter(Boolean)
    .join(' ');
}

export default function LayoutGreenhouseLayer({
  greenhouses,
  interactive,
  selectedId,
  conflictingIds
}: LayoutGreenhouseLayerProps): JSX.Element {
  return (
    <g
      role="graphics-object"
      aria-label={t('bed.layout.greenhouse.layer_label')}
      className={
        interactive ? 'layout-greenhouses' : 'layout-greenhouses--inert'
      }
    >
      {greenhouses.map((greenhouse) => {
        const points = outlinePoints(greenhouse);
        const selected = greenhouse.id === selectedId;
        const { x, y } = greenhouse.position;
        return (
          <g
            key={greenhouse.id}
            className={greenhouseClass(
              selected,
              conflictingIds.includes(greenhouse.id)
            )}
            data-greenhouse-id={greenhouse.id}
          >
            <polygon className="layout-greenhouse__interior" points={points} />
            <polygon className="layout-greenhouse__wall" points={points} />
            <polygon className="layout-greenhouse__wall-hit" points={points} />
            <g
              className="layout-greenhouse__label"
              role="button"
              aria-label={t('bed.layout.greenhouse.label', {
                name: greenhouse.name,
                width: greenhouse.width,
                height: greenhouse.height
              })}
              tabIndex={interactive ? 0 : undefined}
              aria-pressed={interactive ? selected : undefined}
              transform={`translate(${x} ${y}) rotate(${greenhouse.rotation})`}
            >
              <text
                x={LABEL_INSET_CM}
                y={LABEL_INSET_CM}
                dominantBaseline="hanging"
              >
                {greenhouse.name}
              </text>
            </g>
          </g>
        );
      })}
    </g>
  );
}
