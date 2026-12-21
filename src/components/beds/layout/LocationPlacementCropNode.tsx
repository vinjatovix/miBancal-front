import type { JSX, MouseEvent, PointerEvent } from 'react';

import type { CropPlacementItem } from '../../../types/PlantInstance/plantPlacementTypes';
import CropNodeCenterMark from './CropNodeCenterMark';
import { buildCropNodeLabel, cropNodeStatusModifier } from './cropNodeStatus';

export interface LocationPlacementCropNodeProps {
  readonly crop: CropPlacementItem;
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

type SaveConflictRole = NonNullable<CropPlacementItem['saveConflict']>;

const CONFLICT_CLASS_NAMES: Readonly<Record<SaveConflictRole, string>> = {
  offending: `${BLOCK}__node--conflict`,
  colliding: `${BLOCK}__node--conflict-peer`
};

function nodeClassName(
  crop: CropPlacementItem,
  isSingleSelected: boolean,
  isGroupMember: boolean
): string {
  return [
    `${BLOCK}__node`,
    isSingleSelected || isGroupMember ? `${BLOCK}__node--selected` : '',
    isGroupMember && !isSingleSelected ? `${BLOCK}__node--group` : '',
    crop.saveConflict ? CONFLICT_CLASS_NAMES[crop.saveConflict] : '',
    crop.isTransplantSource ? `${BLOCK}__node--transplant-source` : '',
    cropNodeStatusModifier(BLOCK, crop.growthStatus)
  ]
    .filter(Boolean)
    .join(' ');
}

export default function LocationPlacementCropNode({
  crop,
  bedId,
  isSingleSelected,
  isGroupMember,
  onSelectCrop,
  onCropClick,
  onCropPointerDown,
  onCropPointerMove,
  onCropPointerUp
}: LocationPlacementCropNodeProps): JSX.Element {
  const isSelected = isSingleSelected || isGroupMember;
  return (
    <g
      className={nodeClassName(crop, isSingleSelected, isGroupMember)}
      transform={`translate(${crop.position.x} ${crop.position.y})`}
      role="button"
      tabIndex={0}
      aria-label={buildCropNodeLabel(crop)}
      aria-pressed={isSelected}
      onClick={(event) => {
        event.stopPropagation();
        if (onCropClick) {
          onCropClick(event, crop.id, bedId);
        } else {
          onSelectCrop(crop.id);
        }
      }}
      onPointerDown={(event) => onCropPointerDown(crop.id, bedId, event)}
      onPointerMove={onCropPointerMove}
      onPointerUp={onCropPointerUp}
    >
      <circle
        className="location-placement-layer__radius"
        cx={0}
        cy={0}
        r={Math.max(crop.vitalRadius, 1)}
      />
      <CropNodeCenterMark block={BLOCK} status={crop.growthStatus} />
    </g>
  );
}
