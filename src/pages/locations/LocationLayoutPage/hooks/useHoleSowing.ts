import { useCallback, useState } from 'react';

import { t } from '../../../../i18n/core/t';
import '../../../../i18n/messages/cropDetails';
import {
  CROP_ORIGINS,
  originValuesOf,
  type CropOrigin
} from '../../../../shared/utils/cropOrigin';
import {
  evaluateHoleSowing,
  HOLE_SOWING_STATUSES,
  type HoleSowingStatus
} from '../../../../shared/utils/sowingHole/holeSowingEvaluation';
import {
  parseSeedsPerHole,
  proposeSeedsPerHole
} from '../../../../shared/utils/sowingHole/proposedSeeds';
import type { Coordinates } from '../../../../types/PlantInstance/PlantInstance';
import type {
  CropPlacementItem,
  LayoutCreateInput,
  PlantingBed
} from '../../../../types/PlantInstance/plantPlacementTypes';
import { usePlant } from '../../../plants/hooks/usePlant';

function rejectionMessage(status: HoleSowingStatus): string {
  return status === HOLE_SOWING_STATUSES.outOfBounds
    ? t('bed.placement.announce_out_of_bounds')
    : t('bed.placement.announce_collision');
}

function proposedSeedsOf({
  data,
  isError
}: Pick<ReturnType<typeof usePlant>, 'data' | 'isError'>): number {
  return isError || !data ? 1 : proposeSeedsPerHole(data);
}

export interface SowingPlantItem {
  readonly plantId: string;
  readonly commonName: string;
  readonly scientificName?: string;
  readonly vitalRadius: number;
  readonly origin?: CropOrigin;
}

export interface UseHoleSowingOptions {
  readonly addCrops: (
    inputs: readonly LayoutCreateInput[]
  ) => readonly string[];
  readonly onAnnounceError: (message: string) => void;
  readonly cropsByBed: ReadonlyMap<string, readonly CropPlacementItem[]>;
  readonly plantId?: string | null;
  readonly draggedPlantId?: string | null;
  readonly sowingDay: string | null;
}

export interface UseHoleSowingReturn {
  readonly choosePlant: (plantId: string | null) => void;
  readonly seedsText: string;
  readonly setSeedsText: (text: string) => void;
  readonly seedLotId: string | null;
  readonly setSeedLotId: (id: string | null) => void;
  readonly isValid: boolean;
  readonly isLoading: boolean;
  readonly seedCount: number | null;
  readonly placeHole: (
    center: Coordinates,
    bed: PlantingBed,
    plant: SowingPlantItem,
    seedLotId?: string
  ) => readonly string[] | null;
  readonly reset: () => void;
}

export function useHoleSowing({
  addCrops,
  onAnnounceError,
  cropsByBed,
  plantId: sharedPlantId,
  draggedPlantId = null,
  sowingDay
}: UseHoleSowingOptions): UseHoleSowingReturn {
  const [ownPlantId, setOwnPlantId] = useState<string | null>(null);
  const [customSeedsText, setCustomSeedsText] = useState<string | null>(null);
  const [seedLotId, setSeedLotId] = useState<string | null>(null);

  const chosenPlantId =
    sharedPlantId === undefined ? ownPlantId : sharedPlantId;
  const plantQuery = usePlant(chosenPlantId ?? undefined);
  const draggedQuery = usePlant(draggedPlantId ?? undefined);

  const proposedCount = chosenPlantId ? proposedSeedsOf(plantQuery) : 1;

  const seedsText = customSeedsText ?? String(proposedCount);
  const parsedCount = parseSeedsPerHole(seedsText);
  const isValid = parsedCount !== null;
  const isLoading = Boolean(chosenPlantId) && plantQuery.isLoading;

  const hasTypedAmount = chosenPlantId !== null && customSeedsText !== null;
  const usesDraggedAmount = draggedPlantId !== null && !hasTypedAmount;
  const isDraggedPending = usesDraggedAmount && draggedQuery.isPending;
  const holeCount = usesDraggedAmount
    ? proposedSeedsOf(draggedQuery)
    : parsedCount;
  const isHoleBlocked = isLoading && draggedPlantId === null;
  const sowsChosenPlant =
    draggedPlantId === null || draggedPlantId === chosenPlantId;
  const holeSeedLotId = sowsChosenPlant ? seedLotId : null;

  const choosePlant = useCallback((plantId: string | null) => {
    setOwnPlantId(plantId);
    setCustomSeedsText(null);
    setSeedLotId(null);
  }, []);

  const setSeedsText = useCallback((text: string) => {
    setCustomSeedsText(text);
  }, []);

  const placeHole = useCallback(
    (
      center: Coordinates,
      bed: PlantingBed,
      plant: SowingPlantItem,
      seedLotIdOverride?: string
    ): readonly string[] | null => {
      if (sowingDay === null) {
        onAnnounceError(t('cropDetails.sowingDay.required'));
        return null;
      }
      if (isDraggedPending) {
        onAnnounceError(t('bed.placement.announce_seeds_loading'));
        return null;
      }
      if (isHoleBlocked || holeCount === null) {
        return null;
      }

      const { status, positions } = evaluateHoleSowing(
        bed,
        center,
        holeCount,
        cropsByBed.get(bed.id) ?? []
      );
      if (status !== HOLE_SOWING_STATUSES.free) {
        onAnnounceError(rejectionMessage(status));
        return null;
      }

      const effectiveSeedLotId = seedLotIdOverride ?? holeSeedLotId;
      const holeId = crypto.randomUUID();
      const inputs: LayoutCreateInput[] = positions.map((pos) => ({
        bedId: bed.id,
        plantId: plant.plantId,
        commonName: plant.commonName,
        scientificName: plant.scientificName,
        vitalRadius: plant.vitalRadius,
        position: pos,
        sownAt: sowingDay,
        holeId,
        ...originValuesOf(plant.origin ?? CROP_ORIGINS.other, null),
        ...(effectiveSeedLotId ? { seedLotId: effectiveSeedLotId } : {})
      }));

      return addCrops(inputs);
    },
    [
      sowingDay,
      isDraggedPending,
      isHoleBlocked,
      holeCount,
      cropsByBed,
      holeSeedLotId,
      onAnnounceError,
      addCrops
    ]
  );

  const reset = useCallback(() => {
    setOwnPlantId(null);
    setCustomSeedsText(null);
    setSeedLotId(null);
  }, []);

  return {
    choosePlant,
    seedsText,
    setSeedsText,
    seedLotId,
    setSeedLotId,
    isValid,
    isLoading,
    seedCount: isLoading ? null : parsedCount,
    placeHole,
    reset
  };
}
