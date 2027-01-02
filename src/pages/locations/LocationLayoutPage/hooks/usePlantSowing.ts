import { useCallback } from 'react';

import type { ResolvedBed } from '../../../../components/beds/layout/utils/layoutTypes';
import { useIsDesktop } from '../../../../shared/hooks/useIsDesktop';
import { TOAST_VARIANTS } from '../../../../shared/toast/toastStore';
import { useToast } from '../../../../shared/toast/useToast';
import {
  PLANTING_TOOLS,
  type PlantingToolMode
} from '../../../../types/PlantInstance/brushSelectionTypes';
import type { CropPlacementItem } from '../../../../types/PlantInstance/plantPlacementTypes';
import type { PlantListItem } from '../../../../types/Plants/Plant';
import { chosenPlantOf, draggedPlantOf } from './interaction/interactionView';
import type { LayoutInteraction } from './interaction/useLayoutInteraction';
import { usePlanLock } from './interaction/usePlanLock';
import { offersSowingDay, resolveActiveBed } from './sowingSurfaces';
import { useHoleSowing } from './useHoleSowing';
import { useLayoutBrushPlacement } from './useLayoutBrushPlacement';
import {
  useLayoutPalettePlacement,
  type UseLayoutPalettePlacementParams
} from './useLayoutPalettePlacement';
import type { LayoutPlantingHistory } from './useLayoutPlantingHistory';
import { useNewCropOrigin } from './useNewCropOrigin';
import type { SowingDay } from './useSowingDay';

function dayForNewCrops(
  { sowingDay, today, isMissing }: SowingDay,
  isFieldVisible: boolean
): string | null {
  if (!isFieldVisible) return today;
  return isMissing ? null : sowingDay;
}

interface UsePlantSowingParams {
  readonly interaction: LayoutInteraction;
  readonly toolMode: PlantingToolMode;
  readonly beds: readonly ResolvedBed[];
  readonly activeBedId: string | null;
  readonly cropsByBed: ReadonlyMap<string, readonly CropPlacementItem[]>;
  readonly evaluateStored: UseLayoutPalettePlacementParams['evaluateStored'];
  readonly history: Pick<LayoutPlantingHistory, 'addCrops'>;
  readonly sowingDay: SowingDay;
  readonly onAnnounceError: (message: string) => void;
  readonly onClearSelection: () => void;
}

export function usePlantSowing({
  interaction,
  toolMode,
  beds,
  activeBedId,
  cropsByBed,
  evaluateStored,
  history: { addCrops },
  sowingDay,
  onAnnounceError,
  onClearSelection
}: UsePlantSowingParams) {
  const { showSuccessToast, showToast } = useToast();
  const isLocked = usePlanLock(interaction);
  const isDesktop = useIsDesktop();

  const chosenPlant = chosenPlantOf(interaction.state);
  const origin = useNewCropOrigin({
    plant: chosenPlant && {
      id: chosenPlant.id,
      name: chosenPlant.identity.name.primary
    },
    activeBed: resolveActiveBed(beds, activeBedId),
    day: sowingDay
  });
  const newCropsDay = dayForNewCrops(
    sowingDay,
    offersSowingDay(interaction.state)
  );

  const holeSowing = useHoleSowing({
    addCrops,
    onAnnounceError,
    cropsByBed,
    plantId: chosenPlant?.id ?? null,
    draggedPlantId: draggedPlantOf(interaction.state)?.id ?? null,
    sowingDay: newCropsDay
  });

  const palette = useLayoutPalettePlacement({
    beds,
    evaluateStored,
    addCrops,
    placeHole: holeSowing.placeHole,
    onAnnounceError,
    onClearSelection,
    interaction,
    sowingDay: newCropsDay
  });

  const brush = useLayoutBrushPlacement({
    isEnabled: toolMode === PLANTING_TOOLS.brush,
    beds,
    cropsByBed,
    activePlant: palette.activePlant,
    activeBedId,
    onAnnounceSuccess: (msg) => {
      if (isDesktop) showSuccessToast(msg);
    },
    onAnnounceWarning: (msg) =>
      showToast({ message: msg, variant: TOAST_VARIANTS.warning }),
    onAnnounceError,
    addCrops,
    placeHole: holeSowing.placeHole,
    interaction,
    sowingDay: newCropsDay,
    origin: origin.stroke
  });

  const selectPalettePlant = useCallback(
    (plant: PlantListItem | null) => {
      if (isLocked()) return;
      if (plant) palette.selectPalettePlant(plant);
      else palette.cancelPalettePlant();
      holeSowing.choosePlant(plant?.id ?? null);
    },
    [isLocked, palette, holeSowing]
  );

  return {
    palette,
    brush,
    holeSowing,
    origin,
    selectPalettePlant
  };
}
