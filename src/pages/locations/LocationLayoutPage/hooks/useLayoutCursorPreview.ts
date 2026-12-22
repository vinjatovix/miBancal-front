import { useCallback, useEffect, useMemo, useState } from 'react';

import type { ResolvedBed } from '../../../../components/beds/layout/utils/layoutTypes';
import { isModalDialogOpen } from '../../../../shared/utils/modalDialog';
import type {
  BrushPatternType,
  CursorPreview,
  GroupMovePreview,
  PlantingToolMode,
  PointerHover
} from '../../../../types/PlantInstance/brushSelectionTypes';
import type { CropPlacementItem } from '../../../../types/PlantInstance/plantPlacementTypes';
import type { PlantListItem } from '../../../../types/Plants/Plant';
import { planCursorPreview } from './cursorPreviewPlan';
import type { LayoutPlacementPreview } from './useLayoutPalettePlacement';

export interface CursorPreviewContext {
  readonly toolMode: PlantingToolMode;
  readonly beds: readonly ResolvedBed[];
  readonly activeBedId: string | null;
  readonly cropsByBed: ReadonlyMap<string, readonly CropPlacementItem[]>;
}

export interface CursorPreviewSources {
  readonly brush: {
    readonly brushPattern: BrushPatternType;
    readonly isDrawing: boolean;
  };
  readonly palette: {
    readonly activePlant: PlantListItem | null;
    readonly preview: LayoutPlacementPreview | null;
  };
  readonly holeSowing: { readonly seedCount: number | null };
  readonly marquee: { readonly groupMovePreview: GroupMovePreview | null };
}

export interface LayoutCursorPreview {
  readonly preview: CursorPreview | null;
  readonly hoverAt: (hover: PointerHover | null) => void;
  readonly clear: () => void;
}

export function useLayoutCursorPreview(
  context: CursorPreviewContext,
  sources: CursorPreviewSources
): LayoutCursorPreview {
  const [hover, setHover] = useState<PointerHover | null>(null);

  const hoverAt = useCallback((next: PointerHover | null) => {
    setHover(next && !isModalDialogOpen() ? next : null);
  }, []);

  const clear = useCallback(() => setHover(null), []);

  useEffect(() => {
    const handleFocusIn = (): void => {
      if (isModalDialogOpen()) setHover(null);
    };
    document.addEventListener('focusin', handleFocusIn);
    return () => document.removeEventListener('focusin', handleFocusIn);
  }, []);

  const { toolMode, beds, activeBedId, cropsByBed } = context;
  const { brushPattern, isDrawing } = sources.brush;
  const { activePlant, preview: dragPreview } = sources.palette;
  const { seedCount } = sources.holeSowing;
  const { groupMovePreview } = sources.marquee;
  const isSuspended =
    isDrawing || dragPreview !== null || groupMovePreview !== null;

  const preview = useMemo(
    () =>
      planCursorPreview({
        hover,
        toolMode,
        brushPattern,
        activePlant,
        activeBedId,
        beds,
        cropsByBed,
        seedCount,
        isSuspended
      }),
    [
      hover,
      toolMode,
      brushPattern,
      activePlant,
      activeBedId,
      beds,
      cropsByBed,
      seedCount,
      isSuspended
    ]
  );

  return { preview, hoverAt, clear };
}
