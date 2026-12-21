import type { JSX } from 'react';

import { geometryForShape } from '../../../shared/utils/bedShape/bedShapeGeometry';
import type {
  BrushCandidatePosition,
  BrushDirectrix
} from '../../../types/PlantInstance/brushSelectionTypes';
import { BedBrushPreviewLayer } from '../visualizer/BedBrushPreviewLayer';
import { OutlineElement } from './LayoutBedShape';
import type { Point } from './utils/layoutGeometry';
import { layoutBedTransform } from './utils/layoutBedPresentation';
import type { ResolvedBed } from './utils/layoutTypes';

import './transplantPlacementLayer.css';

const BLOCK = 'transplant-placement-layer';

export interface TransplantLayerCrop {
  readonly id: string;
  readonly position: Point;
  readonly vitalRadius: number;
  readonly hasConflict: boolean;
}

export interface TransplantPlacementLayerProps {
  readonly bed: ResolvedBed;
  readonly placed: readonly TransplantLayerCrop[];
  readonly directrix: BrushDirectrix | null;
  readonly candidates: readonly BrushCandidatePosition[];
  readonly markedPositions?: readonly Point[];
}

function cropClassName(crop: TransplantLayerCrop): string {
  return [`${BLOCK}__crop`, crop.hasConflict ? `${BLOCK}__crop--conflict` : '']
    .filter(Boolean)
    .join(' ');
}

export default function TransplantPlacementLayer({
  bed,
  placed,
  directrix,
  candidates,
  markedPositions = []
}: TransplantPlacementLayerProps): JSX.Element {
  const outline = geometryForShape(bed.shape).outline(bed);
  return (
    <g
      className={BLOCK}
      transform={layoutBedTransform(bed)}
      aria-hidden="true"
      data-testid="transplant-placement-layer"
    >
      <OutlineElement outline={outline} className={`${BLOCK}__focus`} />
      {placed.map((crop) => (
        <g
          key={crop.id}
          className={cropClassName(crop)}
          transform={`translate(${crop.position.x} ${crop.position.y})`}
        >
          <circle
            className={`${BLOCK}__radius`}
            r={Math.max(crop.vitalRadius, 1)}
          />
          <circle className={`${BLOCK}__center`} r={1} />
        </g>
      ))}
      {markedPositions.map((point) => (
        <circle
          key={`${point.x}-${point.y}`}
          className={`${BLOCK}__failure`}
          cx={point.x}
          cy={point.y}
          r={3}
        />
      ))}
      <BedBrushPreviewLayer
        directrix={directrix}
        candidates={candidates}
        isDrawing={directrix !== null}
      />
    </g>
  );
}
