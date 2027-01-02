import type { JSX, MouseEvent, PointerEvent } from 'react';

import { t } from '../../../i18n/core/t';
import { useLocalToday } from '../../../shared/hooks/useLocalToday';
import type {
  BrushCandidatePosition,
  BrushDirectrix,
  GroupBoundingBox,
  GroupMovePreview,
  MarqueeBox
} from '../../../types/PlantInstance/brushSelectionTypes';
import type { CropPlacementItem } from '../../../types/PlantInstance/plantPlacementTypes';
import { BedBrushPreviewLayer } from '../visualizer/BedBrushPreviewLayer';
import { BedSelectionBoundingBox } from '../visualizer/BedSelectionBoundingBox';
import { cropHoverText, holeHoverText } from './cropHoverText';
import type { CropHoverHandlers, CropNodeHover } from './hooks/useCropTooltip';
import HoleMarkNode from './HoleMarkNode';
import LocationPlacementCropNode from './LocationPlacementCropNode';
import PlacementPreviewMark from './PlacementPreviewMark';
import type { ResolvedBed } from './utils/layoutTypes';
import { plantingRulesFor } from '../../../shared/utils/bedPlantingRules';
import { useBedHoleMarks } from './hooks/useBedHoleMarks';
import {
  plantEmphasisClass,
  plantNumberDrawing,
  type PlantMarks
} from './utils/plantMarks';
import { layoutBedTransform } from './utils/layoutBedPresentation';

import './locationPlacementLayer.css';

export interface LocationPlacementPreview {
  readonly bedId: string;
  readonly local: { readonly x: number; readonly y: number };
  readonly vitalRadius: number;
  readonly commonName: string;
  readonly hasCollision: boolean;
  readonly isOutOfBounds: boolean;
}

export interface LocationPlacementLayerProps {
  readonly beds: readonly ResolvedBed[];
  readonly cropsByBed: ReadonlyMap<string, readonly CropPlacementItem[]>;
  readonly pxPerCm: number;
  readonly plantMarks?: PlantMarks;
  readonly areCropsLocked?: boolean;
  readonly selectedCropId: string | null;
  readonly selectedCropIds?: ReadonlySet<string>;
  readonly preview: LocationPlacementPreview | null;
  readonly brushDirectrix?: BrushDirectrix | null;
  readonly brushCandidates?: readonly BrushCandidatePosition[];
  readonly isBrushDrawing?: boolean;
  readonly brushBedId?: string | null;
  readonly selectionBox?: GroupBoundingBox | null;
  readonly selectionBedId?: string | null;
  readonly marqueeBox?: MarqueeBox | null;
  readonly marqueeBedId?: string | null;
  readonly groupMovePreview?: GroupMovePreview | null;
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
  readonly hoverHandlers?: CropHoverHandlers;
}

function nodeHover(
  handlers: CropHoverHandlers | undefined,
  cropId: string,
  hoverText: () => string
): CropNodeHover | undefined {
  return (
    handlers && {
      onPointerEnter: (event) => {
        if (event.pointerType === 'touch') return;
        handlers.onCropHoverEnter(cropId, hoverText(), event);
      },
      onPointerMove: handlers.onCropHoverMove,
      onPointerLeave: handlers.onCropHoverLeave
    }
  );
}

export default function LocationPlacementLayer({
  beds,
  cropsByBed,
  pxPerCm,
  plantMarks,
  areCropsLocked = false,
  selectedCropId,
  selectedCropIds = new Set<string>(),
  preview,
  brushDirectrix = null,
  brushCandidates = [],
  isBrushDrawing = false,
  brushBedId = null,
  selectionBox = null,
  selectionBedId = null,
  marqueeBox = null,
  marqueeBedId = null,
  groupMovePreview = null,
  onSelectCrop,
  onCropClick,
  onCropPointerDown,
  hoverHandlers
}: LocationPlacementLayerProps): JSX.Element {
  const today = useLocalToday();
  const holeMarksOf = useBedHoleMarks(beds, cropsByBed, pxPerCm);
  return (
    <g
      className="location-placement-layer"
      role="graphics-object"
      aria-label={t('bed.layout.plants_layer_label')}
    >
      {beds.map((bed) => {
        const crops = cropsByBed.get(bed.id) ?? [];
        const showPreview = preview?.bedId === bed.id;
        const showBrush = isBrushDrawing && brushBedId === bed.id;
        const groupMove =
          groupMovePreview?.bedId === bed.id ? groupMovePreview : null;
        const showSelection =
          selectionBox && selectionBedId === bed.id && !groupMove;
        const showMarquee = marqueeBox && marqueeBedId === bed.id;

        if (
          crops.length === 0 &&
          !showPreview &&
          !showBrush &&
          !showSelection &&
          !showMarquee &&
          !groupMove
        ) {
          return null;
        }

        const { marks, loose, hitPolygons } = holeMarksOf(bed.id);

        return (
          <g key={`placement-${bed.id}`} transform={layoutBedTransform(bed)}>
            {loose.map((crop) => (
              <LocationPlacementCropNode
                key={crop.id}
                crop={crop}
                bedId={bed.id}
                today={today}
                isSingleSelected={crop.id === selectedCropId}
                isGroupMember={selectedCropIds.has(crop.id)}
                pxPerCm={pxPerCm}
                plantNumber={plantNumberDrawing(plantMarks, bed, crop.plantId)}
                emphasisClass={plantEmphasisClass(
                  plantMarks,
                  bed.id,
                  crop.plantId
                )}
                isLocked={areCropsLocked}
                onSelectCrop={onSelectCrop}
                onCropClick={onCropClick}
                onCropPointerDown={onCropPointerDown}
                hover={nodeHover(hoverHandlers, crop.id, () =>
                  cropHoverText(crop, today, bed.bedType)
                )}
              />
            ))}
            {marks.map((mark) => (
              <HoleMarkNode
                key={mark.id}
                mark={mark}
                bedId={bed.id}
                today={today}
                isSingleSelected={mark.crops.some(
                  (c) => c.id === selectedCropId
                )}
                isGroupMember={mark.crops.some((c) =>
                  selectedCropIds.has(c.id)
                )}
                pxPerCm={pxPerCm}
                plantNumber={plantNumberDrawing(plantMarks, bed, mark.plantId)}
                emphasisClass={plantEmphasisClass(
                  plantMarks,
                  bed.id,
                  mark.plantId
                )}
                hitPolygon={hitPolygons.get(mark.id) ?? []}
                isLocked={areCropsLocked}
                onSelectCrop={onSelectCrop}
                onCropClick={onCropClick}
                onCropPointerDown={onCropPointerDown}
                hover={nodeHover(hoverHandlers, mark.crops[0].id, () =>
                  holeHoverText(mark, today)
                )}
              />
            ))}
            {showPreview && preview && (
              <PlacementPreviewMark
                local={preview.local}
                vitalRadius={preview.vitalRadius}
                hasCollision={preview.hasCollision}
                isOutOfBounds={preview.isOutOfBounds}
                showsRadius={plantingRulesFor(bed.bedType).enforcesSpacing}
              />
            )}
            {showBrush && (
              <BedBrushPreviewLayer
                directrix={brushDirectrix}
                candidates={brushCandidates}
                isDrawing={isBrushDrawing}
              />
            )}
            {groupMove?.items.map((item) => (
              <PlacementPreviewMark
                key={`group-move-${item.id}`}
                local={item.local}
                vitalRadius={item.vitalRadius}
                hasCollision={item.hasCollision}
                isOutOfBounds={item.isOutOfBounds}
                showsRadius
                title={item.commonName}
              />
            ))}
            {showSelection && (
              <BedSelectionBoundingBox boundingBox={selectionBox} />
            )}
            {showMarquee && marqueeBox && (
              <rect
                x={marqueeBox.minX}
                y={marqueeBox.minY}
                width={marqueeBox.width}
                height={marqueeBox.height}
                className="location-placement-layer__marquee"
                fill="var(--color-primary)"
                fillOpacity={0.12}
                stroke="var(--color-primary)"
                strokeDasharray="3 3"
                strokeWidth={1}
                pointerEvents="none"
              />
            )}
          </g>
        );
      })}
    </g>
  );
}
