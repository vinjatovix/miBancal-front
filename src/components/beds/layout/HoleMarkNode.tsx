import type { JSX, KeyboardEvent, MouseEvent, PointerEvent } from 'react';

import { plannedHoleDayOf } from '../../../shared/utils/plannedCrop';
import type { HoleMark } from '../../../shared/utils/sowingHole/holeMarks';
import type { Coordinates } from '../../../types/PlantInstance/PlantInstance';
import { cropNodeStatusModifier, PLANNED_NODE_CLASS } from './cropNodeStatus';
import type { CropNodeHover } from './hooks/useCropTooltip';
import HoleMarkGlyph from './HoleMarkGlyph';
import { buildHoleMarkLabel } from './holeMarkLabel';
import type { PlantNumberDrawing } from './utils/plantMarks';

import './plannedCropNode.css';

export interface HoleMarkNodeProps {
  readonly mark: HoleMark;
  readonly bedId: string;
  readonly today: string;
  readonly isSingleSelected: boolean;
  readonly isGroupMember: boolean;
  readonly pxPerCm: number;
  readonly plantNumber?: PlantNumberDrawing;
  readonly emphasisClass?: string;
  readonly hitPolygon: readonly Coordinates[];
  readonly isLocked?: boolean;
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
  readonly hover?: CropNodeHover;
}

const BLOCK = 'location-placement-layer';

export default function HoleMarkNode({
  mark,
  bedId,
  today,
  isSingleSelected,
  isGroupMember,
  pxPerCm,
  plantNumber,
  emphasisClass = '',
  hitPolygon,
  isLocked = false,
  onSelectCrop,
  onCropClick,
  onCropPointerDown,
  hover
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
    cropNodeStatusModifier(BLOCK, firstCrop.growthStatus),
    plannedHoleDayOf(mark.crops, today) === null ? '' : PLANNED_NODE_CLASS,
    emphasisClass
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <g
      className={className}
      transform={`translate(${mark.position.x} ${mark.position.y})`}
      role="button"
      tabIndex={0}
      aria-label={buildHoleMarkLabel(mark, today)}
      aria-pressed={isSelected}
      aria-disabled={isLocked || undefined}
      {...hover}
      onClick={(event) => {
        event.stopPropagation();
        if (isLocked) return;
        if (onCropClick) {
          onCropClick(event, firstCropId, bedId);
        } else {
          onSelectCrop(firstCropId);
        }
      }}
      onKeyDown={(event: KeyboardEvent<SVGGElement>) => {
        if (isLocked) return;
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          event.stopPropagation();
          onSelectCrop(firstCropId);
        }
      }}
      onPointerDown={(event) => onCropPointerDown(firstCropId, bedId, event)}
    >
      <HoleMarkGlyph
        count={mark.count}
        pxPerCm={pxPerCm}
        plantNumber={plantNumber}
        hitPolygon={hitPolygon}
      />
    </g>
  );
}
