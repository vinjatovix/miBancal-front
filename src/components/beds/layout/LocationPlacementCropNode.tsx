import type { JSX, MouseEvent, PointerEvent } from 'react';

import { t } from '../../../i18n/core/t';
import type { CropPlacementItem } from '../../../types/PlantInstance/plantPlacementTypes';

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

type SaveConflictRole = NonNullable<CropPlacementItem['saveConflict']>;

const CONFLICT_CLASS_NAMES: Readonly<Record<SaveConflictRole, string>> = {
  offending: 'location-placement-layer__node--conflict',
  colliding: 'location-placement-layer__node--conflict-peer'
};

const CONFLICT_LABEL_KEYS = {
  offending: 'bed.placement.crop_label_conflict',
  colliding: 'bed.placement.crop_label_conflict_peer'
} as const satisfies Record<SaveConflictRole, string>;

function cropNodeLabel(crop: CropPlacementItem): string {
  const key = crop.saveConflict
    ? CONFLICT_LABEL_KEYS[crop.saveConflict]
    : 'bed.placement.crop_label';
  return t(key, {
    name: crop.commonName,
    x: String(Math.round(crop.position.x)),
    y: String(Math.round(crop.position.y))
  });
}

function nodeClassName(
  crop: CropPlacementItem,
  isSingleSelected: boolean,
  isGroupMember: boolean
): string {
  return [
    'location-placement-layer__node',
    isSingleSelected || isGroupMember
      ? 'location-placement-layer__node--selected'
      : '',
    isGroupMember && !isSingleSelected
      ? 'location-placement-layer__node--group'
      : '',
    crop.saveConflict ? CONFLICT_CLASS_NAMES[crop.saveConflict] : ''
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
      aria-label={cropNodeLabel(crop)}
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
      <circle
        className="location-placement-layer__center"
        cx={0}
        cy={0}
        r={2.5}
      />
    </g>
  );
}
