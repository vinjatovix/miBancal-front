import { useState } from 'react';

import type { BedPlantLegendProps } from '../../../../components/beds/layout/BedPlantLegend';
import { bedPlantLegend } from '../../../../components/beds/layout/utils/bedPlantLegend';
import {
  LAYOUT_MODES,
  type LayoutMode,
  type ResolvedBed
} from '../../../../components/beds/layout/utils/layoutTypes';
import type {
  PlantHighlight,
  PlantMarks
} from '../../../../components/beds/layout/utils/plantMarks';
import { useLocalToday } from '../../../../shared/hooks/useLocalToday';
import type { PlantNumbers } from '../../../../shared/utils/plantNumbers';
import type { CropsByBed } from './layoutPlantingDraftOverlay';

interface UsePlantLegendParams {
  readonly numbers: PlantNumbers;
  readonly bed: ResolvedBed | undefined;
  readonly cropsByBed: CropsByBed;
  readonly mode: LayoutMode;
  readonly isShown: boolean;
}

export interface PlantLegendView {
  readonly marks: PlantMarks | undefined;
  readonly legend: BedPlantLegendProps | null;
}

export function usePlantLegend({
  numbers,
  bed,
  cropsByBed,
  mode,
  isShown
}: UsePlantLegendParams): PlantLegendView {
  const today = useLocalToday();
  const [isExpanded, setIsExpanded] = useState(true);
  const [chosen, setChosen] = useState<PlantHighlight | null>(null);

  if (!isShown || mode === LAYOUT_MODES.position) {
    return { marks: undefined, legend: null };
  }
  const rows = bed
    ? bedPlantLegend(cropsByBed.get(bed.id) ?? [], numbers, today)
    : [];
  if (!bed || mode !== LAYOUT_MODES.read || rows.length === 0) {
    return { marks: { numbers, highlight: null }, legend: null };
  }
  const highlight =
    isExpanded &&
    chosen?.bedId === bed.id &&
    rows.some(({ plantId }) => plantId === chosen.plantId)
      ? chosen
      : null;
  return {
    marks: { numbers, highlight },
    legend: {
      bedName: bed.name,
      rows,
      highlightedPlantId: highlight?.plantId ?? null,
      onTogglePlant: (plantId) =>
        setChosen(
          highlight?.plantId === plantId ? null : { bedId: bed.id, plantId }
        ),
      isExpanded,
      onToggleExpanded: () => setIsExpanded((previous) => !previous)
    }
  };
}
