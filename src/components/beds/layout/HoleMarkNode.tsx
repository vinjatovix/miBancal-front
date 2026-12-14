import type { JSX, KeyboardEvent, MouseEvent, PointerEvent } from 'react';

import { t } from '../../../i18n/core/t';
import {
  holeMarkRadius,
  type HoleMark
} from '../../../shared/utils/sowingHole/holeMarks';
import { cropNodeStatusModifier } from './cropNodeStatus';

import './holeMarkNode.css';

export interface HoleMarkNodeProps {
  readonly mark: HoleMark;
  readonly bedId: string;
  readonly isSingleSelected: boolean;
  readonly isGroupMember: boolean;
  readonly onSelectCrop: (cropId: string) => void;
  readonly onCropClick?: (
    event: MouseEvent<SVGGElement>,
    cropId: string,
    bedId: string
  ) => void;
  readonly onCropPointerDown: (
    cropId: string,
    bedId: string,
    event: PointerEvent<SVGGElement>
  ) => void;
  readonly onCropPointerMove: (event: PointerEvent<SVGGElement>) => void;
  readonly onCropPointerUp: (event: PointerEvent<SVGGElement>) => void;
}

const BLOCK = 'location-placement-layer';

export default function HoleMarkNode({
  mark,
  bedId,
  isSingleSelected,
  isGroupMember,
  onSelectCrop,
  onCropClick,
  onCropPointerDown,
  onCropPointerMove,
  onCropPointerUp
}: HoleMarkNodeProps): JSX.Element {
  const firstCrop = mark.crops[0];
  const firstCropId = firstCrop.id;
  const isSelected = isSingleSelected || isGroupMember;

  const hasConflict = mark.crops.some((c) => c.saveConflict === 'offending');
  const hasConflictPeer = mark.crops.some(
    (c) => c.saveConflict === 'colliding'
  );
  let conflictClass = '';
  if (hasConflict) {
    conflictClass = `${BLOCK}__node--conflict`;
  } else if (hasConflictPeer) {
    conflictClass = `${BLOCK}__node--conflict-peer`;
  }

  const className = [
    `${BLOCK}__node`,
    'hole-mark-node',
    isSelected ? `${BLOCK}__node--selected hole-mark-node--selected` : '',
    isGroupMember && !isSingleSelected ? `${BLOCK}__node--group` : '',
    conflictClass,
    cropNodeStatusModifier(BLOCK, firstCrop.growthStatus)
  ]
    .filter(Boolean)
    .join(' ');

  const label = t('seeds.sowing.mark_aria_label', {
    count: String(mark.count)
  });

  return (
    <g
      className={className}
      transform={`translate(${mark.position.x} ${mark.position.y})`}
      role="button"
      tabIndex={0}
      aria-label={label}
      aria-pressed={isSelected}
      onClick={(event) => {
        event.stopPropagation();
        if (onCropClick) {
          onCropClick(event, firstCropId, bedId);
        } else {
          onSelectCrop(firstCropId);
        }
      }}
      onKeyDown={(event: KeyboardEvent<SVGGElement>) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          event.stopPropagation();
          onSelectCrop(firstCropId);
        }
      }}
      onPointerDown={(event) => onCropPointerDown(firstCropId, bedId, event)}
      onPointerMove={onCropPointerMove}
      onPointerUp={onCropPointerUp}
    >
      <circle
        className="hole-mark-node__circle"
        cx={0}
        cy={0}
        r={holeMarkRadius(firstCrop.vitalRadius)}
      />
      <text
        className="hole-mark-node__count"
        x={0}
        y={0}
        textAnchor="middle"
        dominantBaseline="central"
      >
        {mark.count}
      </text>
    </g>
  );
}
