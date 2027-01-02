import { useCallback, useState } from 'react';

import {
  DEFAULT_ACTIVE_GRID_LAYERS,
  type ActiveGridLayers,
  type BedGridLayerKey
} from '../../../../components/beds/visualizer/utils/bedGridConfig';
import {
  calculateNetAzimuth,
  normalizeAngle
} from '../../../../components/beds/layout/utils/cardinalGeometry';
import { ITEM_GESTURES } from './interaction/gestureTypes';
import { itemGestureOf } from './interaction/interactionView';
import { INTERACTION_EVENTS } from './interaction/layoutInteractionTypes';
import { isPlanLocked } from './interaction/planSaving';
import type { LayoutInteraction } from './interaction/useLayoutInteraction';
import {
  ITEM_KINDS,
  type ResolvedBed
} from '../../../../components/beds/layout/utils/layoutTypes';
import { useNorthAngleMutation } from './useNorthAngleMutation';

export interface UseLayoutVisibilityControlsParams {
  readonly locationId: string;
  readonly etag: string;
  readonly locationNorthAngle: number | null;
  readonly selectedRotation: number;
  readonly hasSelectedBed: boolean;
  readonly onRotationChange: (rotation: number) => void;
  readonly onRotationEnd: () => void;
  readonly selectedBed?: ResolvedBed;
  readonly interaction?: LayoutInteraction;
}

export function useLayoutVisibilityControls({
  locationId,
  etag,
  locationNorthAngle,
  selectedRotation,
  hasSelectedBed,
  onRotationChange,
  onRotationEnd,
  selectedBed,
  interaction
}: UseLayoutVisibilityControlsParams) {
  const northAngleMutation = useNorthAngleMutation({ locationId, etag });
  const [activeGridLayers, setActiveGridLayers] = useState<ActiveGridLayers>(
    DEFAULT_ACTIVE_GRID_LAYERS
  );
  const [showBedNames, setShowBedNames] = useState(true);
  const [showDimensions, setShowDimensions] = useState(false);
  const [showCardinalOrientation, setShowCardinalOrientation] = useState(false);
  const [showPlants, setShowPlants] = useState(true);
  const [showPlantNumbers, setShowPlantNumbers] = useState(true);
  const [calibratedNorth, setCalibratedNorth] = useState<number | null>(null);
  const isLocked = () => isPlanLocked(interaction?.getState());

  const effectiveNorthAngle = calibratedNorth ?? locationNorthAngle;
  const bedAzimuth = hasSelectedBed
    ? calculateNetAzimuth(effectiveNorthAngle, selectedRotation)
    : null;

  const handleBedRotationChange = useCallback(
    (newAzimuth: number): void => {
      const rotation = normalizeAngle(newAzimuth - (effectiveNorthAngle ?? 0));
      onRotationChange(rotation);
    },
    [onRotationChange, effectiveNorthAngle]
  );

  const handleBedRotationStart = (): void => {
    if (!selectedBed) return;
    const { id, position, rotation } = selectedBed;
    interaction?.dispatch({
      type: INTERACTION_EVENTS.itemGestureStarted,
      item: { kind: ITEM_KINDS.bed, id },
      gesture: {
        kind: ITEM_GESTURES.bedRotation,
        from: { id, placement: { position, rotation } }
      }
    });
  };

  const handleToggleGridLayer = (key: BedGridLayerKey): void => {
    setActiveGridLayers((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleToggleGrids = useCallback((): void => {
    setActiveGridLayers((prev) => {
      const anyActive = Object.values(prev).some(Boolean);
      if (anyActive) {
        return {
          sfg: false,
          intermediate: false,
          decimeters: false,
          fine: false
        };
      }
      return DEFAULT_ACTIVE_GRID_LAYERS;
    });
  }, []);

  const calibrateNorth = (angle: number | null): void => {
    if (!isLocked()) setCalibratedNorth(angle);
  };

  const handleSaveNorth = (): void => {
    if (effectiveNorthAngle === null || isLocked()) return;
    northAngleMutation.mutate(effectiveNorthAngle, {
      onSuccess: () => setCalibratedNorth(null)
    });
  };

  const showGrids = Object.values(activeGridLayers).some(Boolean);

  return {
    activeGridLayers,
    showGrids,
    showBedNames,
    showDimensions,
    showCardinalOrientation,
    showPlants,
    showPlantNumbers,
    effectiveNorthAngle,
    bedAzimuth,
    isSavingNorth: northAngleMutation.isPending,
    handleToggleGridLayer,
    handleToggleGrids,
    handleToggleShowNames: () => setShowBedNames((prev) => !prev),
    handleToggleShowDimensions: () => setShowDimensions((prev) => !prev),
    handleToggleShowCardinalOrientation: () =>
      setShowCardinalOrientation((prev) => !prev),
    handleToggleShowPlants: () => setShowPlants((prev) => !prev),
    handleToggleShowPlantNumbers: () => setShowPlantNumbers((prev) => !prev),
    handleBedRotationChange,
    handleBedRotationStart,
    handleBedRotationEnd: onRotationEnd,
    isBedRotating:
      interaction &&
      itemGestureOf(interaction.state)?.kind === ITEM_GESTURES.bedRotation,
    setCalibratedNorth: calibrateNorth,
    handleSaveNorth,
    toolbarProps: {
      activeGridLayers,
      onToggleGridLayer: handleToggleGridLayer,
      showBedNames,
      onToggleShowNames: () => setShowBedNames((prev) => !prev),
      showDimensions,
      onToggleShowDimensions: () => setShowDimensions((prev) => !prev),
      showCardinalOrientation,
      onToggleShowCardinalOrientation: () =>
        setShowCardinalOrientation((prev) => !prev),
      showPlants,
      onToggleShowPlants: () => setShowPlants((prev) => !prev)
    }
  };
}
