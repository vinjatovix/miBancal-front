import { useCallback, useMemo, useState } from 'react';

import { t } from '../../../../i18n/core/t';
import {
  evaluateHoleSowing,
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
  return status === 'out-of-bounds'
    ? t('bed.placement.announce_out_of_bounds')
    : t('bed.placement.announce_collision');
}

export interface SowingPlantItem {
  readonly plantId: string;
  readonly commonName: string;
  readonly scientificName?: string;
  readonly vitalRadius: number;
}

export interface UseHoleSowingOptions {
  readonly addCrops: (
    inputs: readonly LayoutCreateInput[]
  ) => readonly string[];
  readonly onAnnounceError: (message: string) => void;
  readonly cropsByBed: ReadonlyMap<string, readonly CropPlacementItem[]>;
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
  cropsByBed
}: UseHoleSowingOptions): UseHoleSowingReturn {
  const [chosenPlantId, setChosenPlantId] = useState<string | null>(null);
  const [customSeedsText, setCustomSeedsText] = useState<string | null>(null);
  const [seedLotId, setSeedLotId] = useState<string | null>(null);

  const plantQuery = usePlant(chosenPlantId ?? undefined);

  const proposedCount = useMemo(() => {
    if (!chosenPlantId || plantQuery.isError) return 1;
    if (plantQuery.data) return proposeSeedsPerHole(plantQuery.data);
    return 1;
  }, [chosenPlantId, plantQuery.isError, plantQuery.data]);

  const seedsText = customSeedsText ?? String(proposedCount);
  const parsedCount = parseSeedsPerHole(seedsText);
  const isValid = parsedCount !== null;
  const isLoading = Boolean(chosenPlantId) && plantQuery.isLoading;

  const choosePlant = useCallback((plantId: string | null) => {
    setChosenPlantId(plantId);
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
      if (isLoading || parsedCount === null) {
        return null;
      }

      const { status, positions } = evaluateHoleSowing(
        bed,
        center,
        parsedCount,
        cropsByBed.get(bed.id) ?? []
      );
      if (status !== 'free') {
        onAnnounceError(rejectionMessage(status));
        return null;
      }

      const effectiveSeedLotId = seedLotIdOverride ?? seedLotId;
      const holeId = crypto.randomUUID();
      const inputs: LayoutCreateInput[] = positions.map((pos) => ({
        bedId: bed.id,
        plantId: plant.plantId,
        commonName: plant.commonName,
        scientificName: plant.scientificName,
        vitalRadius: plant.vitalRadius,
        position: pos,
        holeId,
        ...(effectiveSeedLotId ? { seedLotId: effectiveSeedLotId } : {})
      }));

      return addCrops(inputs);
    },
    [isLoading, parsedCount, cropsByBed, seedLotId, onAnnounceError, addCrops]
  );

  const reset = useCallback(() => {
    setChosenPlantId(null);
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
