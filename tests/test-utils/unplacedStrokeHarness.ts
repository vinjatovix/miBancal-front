import { act, renderHook } from '@testing-library/react';
import { useCallback, useState } from 'react';
import { vi } from 'vitest';

import type { ResolvedBed } from '../../src/components/beds/layout/utils/layoutTypes';
import { selectedCropIdsOf } from '../../src/pages/locations/LocationLayoutPage/hooks/interaction/interactionView';
import type { LayoutInteractionState } from '../../src/pages/locations/LocationLayoutPage/hooks/interaction/layoutInteractionTypes';
import { useLayoutInteraction } from '../../src/pages/locations/LocationLayoutPage/hooks/interaction/useLayoutInteraction';
import type { UnplacedPlacement } from '../../src/pages/locations/LocationLayoutPage/hooks/useLayoutEditHistory';
import { useUnplacedStroke } from '../../src/pages/locations/LocationLayoutPage/hooks/useUnplacedStroke';
import {
  BRUSH_PATTERNS,
  type BrushPatternType
} from '../../src/types/PlantInstance/brushSelectionTypes';
import type {
  CropPlacementItem,
  UnplacedCrop
} from '../../src/types/PlantInstance/plantPlacementTypes';
import { buildBrushState } from '../fixtures/layoutInteractionFixtures';
import {
  buildUnplacedCrop,
  buildUnplacedCrops,
  STROKE_BED
} from '../fixtures/placeManyFixtures';

const SIX_RADII = [5, 5, 5, 5, 5, 5];

export interface UnplacedStrokeOptions {
  readonly bed?: ResolvedBed;
  readonly radii?: readonly number[];
  readonly placed?: readonly CropPlacementItem[];
  readonly pattern?: BrushPatternType;
  readonly state?: LayoutInteractionState;
}

const OTHER_BED: ResolvedBed = {
  ...STROKE_BED,
  id: 'bed-2',
  name: 'Bancal 2',
  position: { x: 0, y: 200 }
};

export const OTHER_CROP = buildUnplacedCrop('other-crop', 5, OTHER_BED.id);

function useDraft(
  bedId: string,
  selectedCropIds: ReadonlySet<string>,
  placed: readonly CropPlacementItem[],
  crops: readonly UnplacedCrop[]
) {
  const [placements, setPlacements] = useState<readonly UnplacedPlacement[]>(
    []
  );
  const positions = new Map(
    placements.map(({ cropId, position }) => [cropId, position])
  );
  const added = crops.flatMap((crop) => {
    const position = positions.get(crop.id);
    return position ? [{ ...crop, position }] : [];
  });
  const place = useCallback(
    (next: readonly UnplacedPlacement[]) =>
      setPlacements((current) => [...current, ...next]),
    []
  );
  return {
    effectiveCropsByBed: new Map([[bedId, [...placed, ...added]]]),
    markedCrops: [OTHER_CROP, ...crops].filter(
      ({ id }) => selectedCropIds.has(id) && !positions.has(id)
    ),
    place,
    undoAll: () => setPlacements([])
  };
}

export function setUpUnplacedStroke({
  bed = STROKE_BED,
  radii = SIX_RADII,
  placed = [],
  pattern = BRUSH_PATTERNS.singleRow,
  state = buildBrushState({
    selectedCropIds: new Set(buildUnplacedCrops(radii).map((crop) => crop.id))
  })
}: UnplacedStrokeOptions = {}) {
  const placeUnplaced =
    vi.fn<(placements: readonly UnplacedPlacement[]) => void>();
  const crops = buildUnplacedCrops(radii);
  const { result } = renderHook(() => {
    const interaction = useLayoutInteraction(state);
    const { place, undoAll, ...draft } = useDraft(
      bed.id,
      selectedCropIdsOf(interaction.state),
      placed,
      crops
    );
    const unplacedStroke = useUnplacedStroke({
      beds: [bed, OTHER_BED],
      activeBedId: bed.id,
      pattern,
      ...draft,
      placeUnplaced: (placements) => {
        placeUnplaced(placements);
        place(placements);
      },
      interaction
    });
    return { interaction, unplacedStroke, undoAll };
  });
  const run = (action: () => void) => act(action);
  return {
    result,
    placeUnplaced,
    down: (x: number, y = 50) =>
      run(() => result.current.unplacedStroke.down({ x, y })),
    move: (x: number, y = 50) =>
      run(() => result.current.unplacedStroke.move({ x, y })),
    up: () => run(() => result.current.unplacedStroke.up()),
    hover: (x: number) =>
      run(() =>
        result.current.unplacedStroke.hover({
          global: { x, y: 50 }
        })
      )
  };
}
