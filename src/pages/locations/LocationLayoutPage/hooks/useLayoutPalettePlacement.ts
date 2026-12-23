import { useCallback, useRef, useState } from 'react';

import { t } from '../../../../i18n/core/t';
import type { Point } from '../../../../components/beds/layout/utils/layoutGeometry';
import type { ResolvedBed } from '../../../../components/beds/layout/utils/layoutTypes';
import {
  findBedAtPoint,
  globalToBedLocal
} from '../../../../components/beds/layout/utils/plantPlacementGeometry';
import { calculateVitalRadius } from '../../../../components/beds/visualizer/utils/spatialCollisions';
import { groupsByHole } from '../../../../shared/utils/sowingHole/holeSelection';
import type { Coordinates } from '../../../../types/PlantInstance/PlantInstance';
import type { PlantListItem } from '../../../../types/Plants/Plant';
import type { LayoutCreateInput } from '../../../../types/PlantInstance/plantPlacementTypes';
import {
  chosenPlantOf,
  draggedPlantOf,
  showsDropPreview
} from './interaction/interactionView';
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
}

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
  readonly addCrop: (input: LayoutCreateInput) => void;
  readonly placeHole?: (
    center: Coordinates,
    bed: ResolvedBed,
    plant: PlacingPlant
  ) => readonly string[] | null;
  readonly onAnnounceError: (message: string) => void;
  readonly onClearSelection: () => void;
  readonly interaction?: LayoutInteraction;
}

export function useLayoutPalettePlacement({
  beds,
  evaluateStored,
  addCrop,
  placeHole,
  onAnnounceError,
  onClearSelection,
  interaction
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
    (global: Point, plant: PlacingPlant) => {
      const target = resolveTarget(global, plant.vitalRadius);
      if (!target) return;
      if (groupsByHole(target.bed) && placeHole) {
        placeHole(target.stored, target.bed, plant);
        return;
      }
      if (target.isOutOfBounds) {
        onAnnounceError(t('bed.placement.announce_out_of_bounds'));
        return;
      }
      if (target.hasCollision) {
        onAnnounceError(t(collisionAnnouncementKey(target)));
        return;
      }
      addCrop({
        bedId: target.bed.id,
        plantId: plant.plantId,
        commonName: plant.commonName,
        vitalRadius: plant.vitalRadius,
        position: target.stored
      });
    },
    [resolveTarget, placeHole, addCrop, onAnnounceError]
  );

  const endPaletteDrag = useCallback(() => {
    setPreview(null);
    dispatch({ type: INTERACTION_EVENTS.catalogDragEnded });
  }, [dispatch]);

  const dropPlant = useCallback(
    (global: Point, plantId: string) => {
      endPaletteDrag();
      const plant = knownPlants.current.get(plantId);
      if (plant) placeAt(global, toPlacingPlant(plant));
    },
    [endPaletteDrag, placeAt]
  );

  const tapPlace = useCallback(
    (global: Point) => {
      if (!activePlant) {
        onClearSelection();
        return;
      }
      placeAt(global, toPlacingPlant(activePlant));
    },
    [activePlant, placeAt, onClearSelection]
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
    preview: showsDropPreview(state) ? preview : null,
    setPreview,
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
    tapPlace,
    resetPalette
  };
}
