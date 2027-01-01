import type { JSX, MouseEvent, PointerEvent } from 'react';

import type { CropPlacementItem } from '../../../types/PlantInstance/plantPlacementTypes';
import { plannedDayOf } from '../../../shared/utils/plannedCrop';
import type { CropNodeHover } from './hooks/useCropTooltip';
import CropNodeCenterMark from './CropNodeCenterMark';
import {
  buildCropNodeLabel,
  cropNodeStatusModifier,
  PLANNED_NODE_CLASS
} from './cropNodeStatus';

import './plannedCropNode.css';

export interface LocationPlacementCropNodeProps {
  readonly crop: CropPlacementItem;
  readonly bedId: string;
  readonly today: string;
  readonly isSingleSelected: boolean;
  readonly isGroupMember: boolean;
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

type SaveConflictRole = NonNullable<CropPlacementItem['saveConflict']>;

const CONFLICT_CLASS_NAMES: Readonly<Record<SaveConflictRole, string>> = {
  offending: `${BLOCK}__node--conflict`,
  colliding: `${BLOCK}__node--conflict-peer`
};

function nodeClassName(
  crop: CropPlacementItem,
  isPlanned: boolean,
  isSingleSelected: boolean,
  isGroupMember: boolean
): string {
  return [
    `${BLOCK}__node`,
    isSingleSelected || isGroupMember ? `${BLOCK}__node--selected` : '',
    isGroupMember && !isSingleSelected ? `${BLOCK}__node--group` : '',
    crop.saveConflict ? CONFLICT_CLASS_NAMES[crop.saveConflict] : '',
    crop.isTransplantSource ? `${BLOCK}__node--transplant-source` : '',
    cropNodeStatusModifier(BLOCK, crop.growthStatus),
    isPlanned ? PLANNED_NODE_CLASS : ''
  ]
    .filter(Boolean)
    .join(' ');
}

export default function LocationPlacementCropNode({
  crop,
  bedId,
  today,
  isSingleSelected,
  isGroupMember,
  isLocked = false,
  onSelectCrop,
  onCropClick,
  onCropPointerDown,
  hover
}: LocationPlacementCropNodeProps): JSX.Element {
  const isPlanned = plannedDayOf(crop, today) !== null;
  const isSelected = isSingleSelected || isGroupMember;
  return (
    <g
      className={nodeClassName(
        crop,
        isPlanned,
        isSingleSelected,
        isGroupMember
      )}
      transform={`translate(${crop.position.x} ${crop.position.y})`}
      role="button"
      tabIndex={0}
      aria-label={buildCropNodeLabel(crop, today)}
      aria-pressed={isSelected}
      aria-disabled={isLocked || undefined}
      {...hover}
      onClick={(event) => {
        event.stopPropagation();
        if (isLocked) return;
        if (onCropClick) {
          onCropClick(event, crop.id, bedId);
        } else {
          onSelectCrop(crop.id);
        }
      }}
      onPointerDown={(event) => onCropPointerDown(crop.id, bedId, event)}
    >
      <circle
        className="location-placement-layer__radius"
        cx={0}
        cy={0}
        r={Math.max(crop.vitalRadius, 1)}
      />
      <CropNodeCenterMark
        block={BLOCK}
        status={crop.growthStatus}
        isPlanned={isPlanned}
      />
    </g>
  );
}
