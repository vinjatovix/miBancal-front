import type { JSX } from 'react';

import { plantingRulesFor } from '../../../shared/utils/bedPlantingRules';
import type { CursorPreview } from '../../../types/PlantInstance/brushSelectionTypes';
import PlacementPreviewMark from './PlacementPreviewMark';
import { layoutBedTransform } from './utils/layoutBedPresentation';
import type { ResolvedBed } from './utils/layoutTypes';

export interface LocationCursorPreviewLayerProps {
  readonly beds: readonly ResolvedBed[];
  readonly preview: CursorPreview | null;
}

export default function LocationCursorPreviewLayer({
  beds,
  preview
}: LocationCursorPreviewLayerProps): JSX.Element | null {
  const bed = preview ? beds.find((item) => item.id === preview.bedId) : null;
  if (!preview || !bed) return null;
  const showsRadius = plantingRulesFor(bed.bedType).enforcesSpacing;
  return (
    <g
      className="location-cursor-preview-layer"
      aria-hidden="true"
      pointerEvents="none"
      transform={layoutBedTransform(bed)}
    >
      {preview.items.map((item) => (
        <PlacementPreviewMark
          key={item.id}
          local={item.local}
          vitalRadius={item.vitalRadius}
          hasCollision={item.hasCollision}
          isOutOfBounds={item.isOutOfBounds}
          showsRadius={showsRadius}
        />
      ))}
    </g>
  );
}
