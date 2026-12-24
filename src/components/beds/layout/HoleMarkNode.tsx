import type { JSX, KeyboardEvent, MouseEvent, PointerEvent } from 'react';

import { t } from '../../../i18n/core/t';
import type { HoleMark } from '../../../shared/utils/sowingHole/holeMarks';
import type { Coordinates } from '../../../types/PlantInstance/PlantInstance';
import { cropNodeStatusModifier } from './cropNodeStatus';
import HoleMarkGlyph from './HoleMarkGlyph';

export interface HoleMarkNodeProps {
  readonly mark: HoleMark;
  readonly bedId: string;
  readonly isSingleSelected: boolean;
  readonly isGroupMember: boolean;
  readonly pxPerCm: number;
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
}

const BLOCK = 'location-placement-layer';

export default function HoleMarkNode({
  mark,
  bedId,
  isSingleSelected,
  isGroupMember,
  pxPerCm,
  hitPolygon,
  isLocked = false,
  onSelectCrop,
  onCropClick,
  onCropPointerDown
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
      aria-disabled={isLocked || undefined}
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
        hitPolygon={hitPolygon}
      />
    </g>
  );
}
