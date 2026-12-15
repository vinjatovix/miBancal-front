import { useCallback, useMemo, useState } from 'react';

import { t } from '../../../../i18n/core/t';
import { occupiesSamePosition } from '../../../../shared/utils/bedPlantingRules';
import {
  isLocalDiscInBed,
  isLocalPointInBed
} from '../../../../shared/utils/bedShape/bedShapeGeometry';
import { spaceOccupyingCrops } from '../../../../shared/utils/cropSpaceOccupancy';
import { placeHoleSeeds } from '../../../../shared/utils/sowingHole/holeLayout';
import { HOLE_MARK_RADIUS_CM } from '../../../../shared/utils/sowingHole/holeMarks';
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

      if (!isLocalDiscInBed(bed, center, HOLE_MARK_RADIUS_CM)) {
        onAnnounceError(t('bed.placement.announce_out_of_bounds'));
        return null;
      }

      const bedCrops = cropsByBed.get(bed.id) ?? [];
      const isFree = (point: Coordinates): boolean => {
        if (!isLocalPointInBed(bed, point)) return false;
        return !spaceOccupyingCrops(bedCrops).some((crop) =>
          occupiesSamePosition(crop.position, point)
        );
      };

      const positions = placeHoleSeeds(center, parsedCount, isFree);
      if (!positions) {
        onAnnounceError(t('bed.placement.announce_collision'));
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
    placeHole,
    reset
  };
}
