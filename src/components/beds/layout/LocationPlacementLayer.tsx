import type { JSX, MouseEvent, PointerEvent } from 'react';

import { t } from '../../../i18n/core/t';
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
import HoleMarkNode from './HoleMarkNode';
import LocationPlacementCropNode from './LocationPlacementCropNode';
import type { ResolvedBed } from './utils/layoutTypes';
import { plantingRulesFor } from '../../../shared/utils/bedPlantingRules';
import { useBedHoleMarks } from './hooks/useBedHoleMarks';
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
  readonly isSowing?: boolean;
  readonly selectedCropId: string | null;
  readonly selectedCropIds?: ReadonlySet<string>;
  readonly preview: LocationPlacementPreview | null;
  readonly brushDirectrix?: BrushDirectrix | null;
  readonly brushCandidates?: readonly BrushCandidatePosition[];
  readonly isBrushDrawing?: boolean;
  readonly brushBedId?: string | null;
  readonly boundingBox?: GroupBoundingBox | null;
  readonly boundingBoxBedId?: string | null;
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
  readonly onCropPointerMove: (event: PointerEvent<SVGGElement>) => void;
  readonly onCropPointerUp: (event: PointerEvent<SVGGElement>) => void;
}

export default function LocationPlacementLayer({
  beds,
  cropsByBed,
  pxPerCm,
  isSowing = false,
  selectedCropId,
  selectedCropIds = new Set<string>(),
  preview,
  brushDirectrix = null,
  brushCandidates = [],
  isBrushDrawing = false,
  brushBedId = null,
  boundingBox = null,
  boundingBoxBedId = null,
  marqueeBox = null,
  marqueeBedId = null,
  groupMovePreview = null,
  onSelectCrop,
  onCropClick,
  onCropPointerDown,
  onCropPointerMove,
  onCropPointerUp
}: LocationPlacementLayerProps): JSX.Element {
  const holeMarksOf = useBedHoleMarks(beds, cropsByBed, pxPerCm, isSowing);
  return (
    <g
      className="location-placement-layer"
      role="group"
      aria-label={t('bed.layout.plants_layer_label')}
    >
      {beds.map((bed) => {
        const crops = cropsByBed.get(bed.id) ?? [];
        const showPreview = preview?.bedId === bed.id;
        const showBrush = isBrushDrawing && brushBedId === bed.id;
        const groupMove =
          groupMovePreview?.bedId === bed.id ? groupMovePreview : null;
        const showBounding = Boolean(
          !groupMove && boundingBox && boundingBoxBedId === bed.id
        );
        const showMarquee = marqueeBox && marqueeBedId === bed.id;

        if (
          crops.length === 0 &&
          !showPreview &&
          !showBrush &&
          !showBounding &&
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
                isSingleSelected={crop.id === selectedCropId}
                isGroupMember={selectedCropIds.has(crop.id)}
                onSelectCrop={onSelectCrop}
                onCropClick={onCropClick}
                onCropPointerDown={onCropPointerDown}
                onCropPointerMove={onCropPointerMove}
                onCropPointerUp={onCropPointerUp}
              />
            ))}
            {marks.map((mark) => (
              <HoleMarkNode
                key={mark.id}
                mark={mark}
                bedId={bed.id}
                isSingleSelected={mark.crops.some(
                  (c) => c.id === selectedCropId
                )}
                isGroupMember={mark.crops.some((c) =>
                  selectedCropIds.has(c.id)
                )}
                pxPerCm={pxPerCm}
                hitPolygon={hitPolygons.get(mark.id) ?? []}
                onSelectCrop={onSelectCrop}
                onCropClick={onCropClick}
                onCropPointerDown={onCropPointerDown}
                onCropPointerMove={onCropPointerMove}
                onCropPointerUp={onCropPointerUp}
              />
            ))}
            {showPreview && preview && (
              <g
                className={[
                  'location-placement-layer__preview',
                  preview.hasCollision
                    ? 'location-placement-layer__preview--collision'
                    : '',
                  preview.isOutOfBounds
                    ? 'location-placement-layer__preview--out'
                    : ''
                ]
                  .filter(Boolean)
                  .join(' ')}
                transform={`translate(${preview.local.x} ${preview.local.y})`}
                pointerEvents="none"
              >
                {plantingRulesFor(bed.bedType).enforcesSpacing && (
                  <circle
                    className="location-placement-layer__radius"
                    cx={0}
                    cy={0}
                    r={Math.max(preview.vitalRadius, 1)}
                  />
                )}
                <circle
                  className="location-placement-layer__center"
                  cx={0}
                  cy={0}
                  r={2.5}
                />
              </g>
            )}
            {showBrush && (
              <BedBrushPreviewLayer
                directrix={brushDirectrix}
                candidates={brushCandidates}
                isDrawing={isBrushDrawing}
              />
            )}
            {groupMove?.items.map((item) => (
              <g
                key={`group-move-${item.id}`}
                className={[
                  'location-placement-layer__preview',
                  item.hasCollision
                    ? 'location-placement-layer__preview--collision'
                    : '',
                  item.isOutOfBounds
                    ? 'location-placement-layer__preview--out'
                    : ''
                ]
                  .filter(Boolean)
                  .join(' ')}
                transform={`translate(${item.local.x} ${item.local.y})`}
                pointerEvents="none"
              >
                <title>{item.commonName}</title>
                <circle
                  className="location-placement-layer__radius"
                  cx={0}
                  cy={0}
                  r={Math.max(item.vitalRadius, 1)}
                />
                <circle
                  className="location-placement-layer__center"
                  cx={0}
                  cy={0}
                  r={2.5}
                />
              </g>
            ))}
            {showBounding && (
              <BedSelectionBoundingBox boundingBox={boundingBox} />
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
