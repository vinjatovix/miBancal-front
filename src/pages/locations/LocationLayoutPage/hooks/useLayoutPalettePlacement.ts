import { useCallback, useRef, useState } from 'react';

import { t } from '../../../../i18n/core/t';
import '../../../../i18n/messages/cropDetails';
import type { Point } from '../../../../components/beds/layout/utils/layoutGeometry';
import type { ResolvedBed } from '../../../../components/beds/layout/utils/layoutTypes';
import {
  findBedAtPoint,
  globalToBedLocal
} from '../../../../components/beds/layout/utils/plantPlacementGeometry';
import { calculateVitalRadius } from '../../../../components/beds/visualizer/utils/spatialCollisions';
import type { CropOrigin } from '../../../../shared/utils/cropOrigin';
import { groupsByHole } from '../../../../shared/utils/sowingHole/holeSelection';
import type { Coordinates } from '../../../../types/PlantInstance/PlantInstance';
import type { PlantListItem } from '../../../../types/Plants/Plant';
import type { LayoutCreateInput } from '../../../../types/PlantInstance/plantPlacementTypes';
import { chosenPlantOf, draggedPlantOf } from './interaction/interactionView';
import { RESTING_BRUSH_STATE } from './interaction/layoutInteractionReducer';
import { INTERACTION_EVENTS } from './interaction/layoutInteractionTypes';
import {
  useSharedInteraction,
  type LayoutInteraction
} from './interaction/useLayoutInteraction';
import {
  collisionAnnouncementKey,
  type StoredPlacementEvaluation
} from './layoutPlantingOperations';

export interface LayoutPlacementPreview {
  readonly bedId: string;
  readonly local: Point;
  readonly vitalRadius: number;
  readonly commonName: string;
  readonly hasCollision: boolean;
  readonly isOutOfBounds: boolean;
}

export interface PlacingPlant {
  readonly plantId: string;
  readonly commonName: string;
  readonly vitalRadius: number;
  readonly origin?: CropOrigin;
}

const NOTHING_PLACED: readonly string[] = [];

export type PlaceHole = (
  center: Coordinates,
  bed: ResolvedBed,
  plant: PlacingPlant
) => readonly string[] | null;

export function toPlacingPlant(plant: PlantListItem): PlacingPlant {
  return {
    plantId: plant.id,
    commonName: plant.identity.name.primary,
    vitalRadius: calculateVitalRadius(plant.traits.spacingCm?.min)
  };
}

export interface UseLayoutPalettePlacementParams {
  readonly beds: readonly ResolvedBed[];
  readonly evaluateStored: (
    bed: ResolvedBed,
    stored: Coordinates,
    vitalRadius: number
  ) => StoredPlacementEvaluation;
  readonly addCrops: (
    inputs: readonly LayoutCreateInput[]
  ) => readonly string[];
  readonly placeHole?: PlaceHole;
  readonly onAnnounceError: (message: string) => void;
  readonly onClearSelection: () => void;
  readonly interaction?: LayoutInteraction;
  readonly sowingDay: string | null;
}

export function useLayoutPalettePlacement({
  beds,
  evaluateStored,
  addCrops,
  placeHole,
  onAnnounceError,
  onClearSelection,
  interaction,
  sowingDay
}: UseLayoutPalettePlacementParams) {
  const { state, getState, dispatch } = useSharedInteraction(
    interaction,
    RESTING_BRUSH_STATE
  );
  const activePlant = chosenPlantOf(state);
  const [preview, setPreview] = useState<LayoutPlacementPreview | null>(null);
  const knownPlants = useRef(new Map<string, PlantListItem>());

  const resolveTarget = useCallback(
    (global: Point, vitalRadius: number) => {
      const bed = findBedAtPoint(beds, global);
      if (!bed) return null;
      const local = globalToBedLocal(bed, global);
      const evaluation = evaluateStored(bed, local, vitalRadius);
      return { bed, local, stored: local, ...evaluation };
    },
    [beds, evaluateStored]
  );

  const placeAt = useCallback(
    (global: Point, plant: PlacingPlant): readonly string[] => {
      const target = resolveTarget(global, plant.vitalRadius);
      if (!target) return NOTHING_PLACED;
      if (sowingDay === null) {
        onAnnounceError(t('cropDetails.sowingDay.required'));
        return NOTHING_PLACED;
      }
      if (groupsByHole(target.bed) && placeHole) {
        return placeHole(target.stored, target.bed, plant) ?? NOTHING_PLACED;
      }
      if (target.isOutOfBounds) {
        onAnnounceError(t('bed.placement.announce_out_of_bounds'));
        return NOTHING_PLACED;
      }
      if (target.hasCollision) {
        onAnnounceError(t(collisionAnnouncementKey(target)));
        return NOTHING_PLACED;
      }
      return addCrops([
        {
          bedId: target.bed.id,
          plantId: plant.plantId,
          commonName: plant.commonName,
          vitalRadius: plant.vitalRadius,
          position: target.stored,
          sownAt: sowingDay
        }
      ]);
    },
    [resolveTarget, placeHole, addCrops, onAnnounceError, sowingDay]
  );

  const endPaletteDrag = useCallback(() => {
    setPreview(null);
    dispatch({ type: INTERACTION_EVENTS.catalogDragEnded });
  }, [dispatch]);

  const dropPlant = useCallback(
    (
      global: Point,
      plantId: string,
      onPlaced?: (cropIds: readonly string[]) => void
    ) => {
      endPaletteDrag();
      const plant = knownPlants.current.get(plantId);
      if (!plant) return;
      const cropIds = placeAt(global, toPlacingPlant(plant));
      if (cropIds.length > 0) onPlaced?.(cropIds);
    },
    [endPaletteDrag, placeAt]
  );

  const updateDropPreview = useCallback(
    (global: Point) => {
      const dragged = draggedPlantOf(getState());
      if (!dragged) return;
      const plant = toPlacingPlant(dragged);
      const target = resolveTarget(global, plant.vitalRadius);
      setPreview(
        target
          ? {
              bedId: target.bed.id,
              local: target.local,
              vitalRadius: plant.vitalRadius,
              commonName: plant.commonName,
              hasCollision: target.hasCollision,
              isOutOfBounds: target.isOutOfBounds
            }
          : null
      );
    },
    [getState, resolveTarget]
  );

  const releasePlant = useCallback(
    () => dispatch({ type: INTERACTION_EVENTS.plantReleased }),
    [dispatch]
  );

  const resetPalette = useCallback(() => {
    endPaletteDrag();
    releasePlant();
  }, [endPaletteDrag, releasePlant]);

  return {
    activePlant,
    activePlantId: activePlant?.id ?? null,
    activePlantName: activePlant?.identity.name.primary ?? null,
    preview: draggedPlantOf(state) ? preview : null,
    selectPalettePlant: (p: PlantListItem) => {
      knownPlants.current.set(p.id, p);
      dispatch({ type: INTERACTION_EVENTS.plantChosen, plant: p });
      onClearSelection();
    },
    cancelPalettePlant: releasePlant,
    dragPalettePlant: (p: PlantListItem) => {
      knownPlants.current.set(p.id, p);
      setPreview(null);
      dispatch({ type: INTERACTION_EVENTS.catalogDragStarted, plant: p });
    },
    endPaletteDrag,
    updateDropPreview,
    clearPreview: () => setPreview(null),
    dropPlant,
    resetPalette
  };
}
