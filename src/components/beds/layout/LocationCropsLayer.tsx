import type { JSX, KeyboardEvent, MouseEvent, PointerEvent } from 'react';

import { t } from '../../../i18n/core/t';
import { useLocalToday } from '../../../shared/hooks/useLocalToday';
import { isLivingGrowthStatus } from '../../../shared/utils/cropGrowthStatus';
import {
  plannedDayOf,
  plannedHoleDayOf
} from '../../../shared/utils/plannedCrop';
import type { CropPlacementItem } from '../../../types/PlantInstance/plantPlacementTypes';
import CropNodeCenterMark from './CropNodeCenterMark';
import {
  buildCropNodeLabel,
  cropNodeStatusModifier,
  PLANNED_NODE_CLASS,
  withPlannedDay
} from './cropNodeStatus';
import { buildHoleMarkLabel } from './holeMarkLabel';
import type { ResolvedBed } from './utils/layoutTypes';
import { layoutBedTransform } from './utils/layoutBedPresentation';
import HoleMarkGlyph from './HoleMarkGlyph';
import { useBedHoleMarks } from './hooks/useBedHoleMarks';

import './locationCropsLayer.css';
import './plannedCropNode.css';

const BLOCK = 'location-crops-layer';

function cropHoverLabel(crop: CropPlacementItem, today: string): string {
  return isLivingGrowthStatus(crop.growthStatus)
    ? withPlannedDay(crop.commonName, plannedDayOf(crop, today), today)
    : buildCropNodeLabel(crop, today);
}

function cropNodeClassName(
  crop: CropPlacementItem,
  isPlanned: boolean
): string {
  return [
    `${BLOCK}__node`,
    cropNodeStatusModifier(BLOCK, crop.growthStatus),
    isPlanned ? PLANNED_NODE_CLASS : ''
  ]
    .filter(Boolean)
    .join(' ');
}

export interface LocationCropsLayerProps {
  readonly beds: readonly ResolvedBed[];
  readonly cropsByBed: ReadonlyMap<string, readonly CropPlacementItem[]>;
  readonly pxPerCm: number;
  readonly decorative?: boolean;
  readonly onInspectCrop?: (cropId: string) => void;
  readonly onSelectCrop?: (cropId: string) => void;
  readonly onCropHoverEnter?: (
    cropId: string,
    label: string,
    event: PointerEvent<SVGGElement>
  ) => void;
  readonly onCropHoverMove?: (event: PointerEvent<SVGGElement>) => void;
  readonly onCropHoverLeave?: () => void;
}

export default function LocationCropsLayer({
  beds,
  cropsByBed,
  pxPerCm,
  decorative = false,
  onInspectCrop,
  onSelectCrop,
  onCropHoverEnter,
  onCropHoverMove,
  onCropHoverLeave
}: LocationCropsLayerProps): JSX.Element {
  const today = useLocalToday();
  const holeMarksOf = useBedHoleMarks(beds, cropsByBed, pxPerCm);
  const rootClassName = decorative
    ? 'location-crops-layer location-crops-layer--decorative'
    : 'location-crops-layer';
  const rootAriaProps = decorative
    ? { 'aria-hidden': true }
    : {
        role: 'group',
        'aria-label': t('bed.layout.plants_layer_label')
      };
  return (
    <g className={rootClassName} {...rootAriaProps}>
      {beds.map((bed) => {
        if ((cropsByBed.get(bed.id) ?? []).length === 0) return null;
        const { marks, loose, hitPolygons } = holeMarksOf(bed.id);
        return (
          <g key={`crops-${bed.id}`} transform={layoutBedTransform(bed)}>
            {loose.map((crop) => {
              const local = crop.position;
              const isPlanned = plannedDayOf(crop, today) !== null;

              const handlePointerDown = (event: PointerEvent<SVGGElement>) => {
                event.stopPropagation();
              };

              const handleClick = (event: MouseEvent<SVGGElement>) => {
                event.stopPropagation();
                onInspectCrop?.(crop.id);
                onSelectCrop?.(crop.id);
              };

              const handleKeyDown = (event: KeyboardEvent<SVGGElement>) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  event.stopPropagation();
                  onInspectCrop?.(crop.id);
                  onSelectCrop?.(crop.id);
                }
              };

              const interactiveProps = decorative
                ? { 'aria-hidden': true }
                : {
                    role: 'button',
                    tabIndex: 0,
                    'aria-label': buildCropNodeLabel(crop, today),
                    onPointerDown: handlePointerDown,
                    onPointerEnter: (event: PointerEvent<SVGGElement>) =>
                      onCropHoverEnter?.(
                        crop.id,
                        cropHoverLabel(crop, today),
                        event
                      ),
                    onPointerMove: onCropHoverMove,
                    onPointerLeave: onCropHoverLeave,
                    onClick: handleClick,
                    onKeyDown: handleKeyDown
                  };

              return (
                <g
                  key={crop.id}
                  className={cropNodeClassName(crop, isPlanned)}
                  transform={`translate(${local.x} ${local.y})`}
                  {...interactiveProps}
                >
                  <circle
                    className="location-crops-layer__hit"
                    cx={0}
                    cy={0}
                    r={Math.max(crop.vitalRadius, 8)}
                  />
                  <circle
                    className="location-crops-layer__radius"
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
            })}
            {marks.map((mark) => {
              const firstCrop = mark.crops[0];
              const firstCropId = firstCrop.id;
              const local = mark.position;

              const handlePointerDown = (event: PointerEvent<SVGGElement>) => {
                event.stopPropagation();
              };

              const handleClick = (event: MouseEvent<SVGGElement>) => {
                event.stopPropagation();
                onInspectCrop?.(firstCropId);
                onSelectCrop?.(firstCropId);
              };

              const handleKeyDown = (event: KeyboardEvent<SVGGElement>) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  event.stopPropagation();
                  onInspectCrop?.(firstCropId);
                  onSelectCrop?.(firstCropId);
                }
              };

              const label = buildHoleMarkLabel(mark, today);
              const plannedClass =
                plannedHoleDayOf(mark.crops, today) === null
                  ? ''
                  : ` ${PLANNED_NODE_CLASS}`;

              const interactiveProps = decorative
                ? { 'aria-hidden': true }
                : {
                    role: 'button',
                    tabIndex: 0,
                    'aria-label': label,
                    onPointerDown: handlePointerDown,
                    onPointerEnter: (event: PointerEvent<SVGGElement>) =>
                      onCropHoverEnter?.(firstCropId, label, event),
                    onPointerMove: onCropHoverMove,
                    onPointerLeave: onCropHoverLeave,
                    onClick: handleClick,
                    onKeyDown: handleKeyDown
                  };

              return (
                <g
                  key={mark.id}
                  className={`${BLOCK}__node hole-mark-node${plannedClass}`}
                  transform={`translate(${local.x} ${local.y})`}
                  {...interactiveProps}
                >
                  <HoleMarkGlyph
                    count={mark.count}
                    pxPerCm={pxPerCm}
                    hitPolygon={hitPolygons.get(mark.id) ?? []}
                  />
                </g>
              );
            })}
          </g>
        );
      })}
    </g>
  );
}
