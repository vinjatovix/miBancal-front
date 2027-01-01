import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { evaluateStoredPlacement } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/layoutPlantingOperations';
import {
  toPlacingPlant,
  useLayoutPalettePlacement
} from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useLayoutPalettePlacement';
import { SEEDBED_TYPE } from '../../../../../src/types/Bed/Bed';
import type { ResolvedBed } from '../../../../../src/components/beds/layout/utils/layoutTypes';
import { buildCropPlacementItem } from '../../../../fixtures/plantInstances/buildPlantInstance';
import { buildPlantListItem } from '../../../../fixtures/plants/buildPlantListItem';

const bed: ResolvedBed = {
  id: 'bed-a',
  name: 'Bancal A',
  width: 100,
  height: 100,
  shape: { kind: 'rectangle' },
  position: { x: 0, y: 0 },
  rotation: 0
};

const plant = buildPlantListItem({ id: 'plant-1' });

function setup(
  evaluation: { hasCollision: boolean; isOutOfBounds: boolean } = {
    hasCollision: false,
    isOutOfBounds: false
  }
) {
  const evaluateStored = vi.fn(() => evaluation);
  const addCrops = vi.fn(() => ['new-crop']);
  const onAnnounceError = vi.fn();
  const onClearSelection = vi.fn();
  const utils = renderHook(() =>
    useLayoutPalettePlacement({
      beds: [bed],
      evaluateStored,
      addCrops,
      onAnnounceError,
      onClearSelection,
      sowingDay: '2026-12-04'
    })
  );
  return {
    ...utils,
    evaluateStored,
    addCrops,
    onAnnounceError,
    onClearSelection
  };
}

describe('toPlacingPlant', () => {
  it('maps a plant list item to a placing plant', () => {
    const placing = toPlacingPlant(plant);
    expect(placing.plantId).toBe('plant-1');
    expect(placing.commonName).toBe(plant.identity.name.primary);
    expect(placing.vitalRadius).toBeGreaterThan(0);
  });
});

describe('useLayoutPalettePlacement', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('selects and toggles the active palette plant', () => {
    const { result, onClearSelection } = setup();
    act(() => result.current.selectPalettePlant(plant));
    expect(result.current.activePlantId).toBe('plant-1');
    expect(result.current.activePlantName).toBe(plant.identity.name.primary);
    expect(onClearSelection).toHaveBeenCalled();
    act(() => result.current.selectPalettePlant(plant));
    expect(result.current.activePlantId).toBeNull();
  });

  it('cancels the active palette plant', () => {
    const { result } = setup();
    act(() => result.current.selectPalettePlant(plant));
    act(() => result.current.cancelPalettePlant());
    expect(result.current.activePlantId).toBeNull();
  });

  it('drops the active plant on a bed', () => {
    const { result, addCrops } = setup();
    act(() => result.current.selectPalettePlant(plant));
    act(() => result.current.dropPlant({ x: 50, y: 50 }, plant.id));
    expect(addCrops).toHaveBeenCalledWith([
      expect.objectContaining({ bedId: 'bed-a', plantId: 'plant-1' })
    ]);
  });

  it('places nothing without an active plant', () => {
    const { result, addCrops } = setup();
    act(() => result.current.dropPlant({ x: 50, y: 50 }, plant.id));
    expect(addCrops).not.toHaveBeenCalled();
  });

  it('does not place outside any bed', () => {
    const { result, addCrops } = setup();
    act(() => result.current.selectPalettePlant(plant));
    act(() => result.current.dropPlant({ x: 500, y: 500 }, plant.id));
    expect(addCrops).not.toHaveBeenCalled();
  });

  it('announces out-of-bounds and collision placements', () => {
    const outside = setup({ hasCollision: false, isOutOfBounds: true });
    act(() => outside.result.current.selectPalettePlant(plant));
    act(() => outside.result.current.dropPlant({ x: 50, y: 50 }, plant.id));
    expect(outside.addCrops).not.toHaveBeenCalled();
    expect(outside.onAnnounceError).toHaveBeenCalledTimes(1);

    const colliding = setup({ hasCollision: true, isOutOfBounds: false });
    act(() => colliding.result.current.selectPalettePlant(plant));
    act(() => colliding.result.current.dropPlant({ x: 50, y: 50 }, plant.id));
    expect(colliding.addCrops).not.toHaveBeenCalled();
    expect(colliding.onAnnounceError).toHaveBeenCalledTimes(1);
  });

  it('drops a dragged plant and updates the drop preview', () => {
    const { result, addCrops } = setup();
    act(() => result.current.dragPalettePlant(plant));
    act(() => result.current.updateDropPreview({ x: 50, y: 50 }));
    expect(result.current.preview).toMatchObject({ bedId: 'bed-a' });
    act(() => result.current.updateDropPreview({ x: 500, y: 500 }));
    expect(result.current.preview).toBeNull();
    act(() => result.current.dropPlant({ x: 50, y: 50 }, 'plant-1'));
    expect(addCrops).toHaveBeenCalled();
  });

  it('ignores drop preview updates without a dragging plant', () => {
    const { result } = setup();
    act(() => result.current.updateDropPreview({ x: 50, y: 50 }));
    expect(result.current.preview).toBeNull();
  });

  it('ignores dropping an unknown plant id', () => {
    const { result, addCrops } = setup();
    act(() => result.current.dropPlant({ x: 50, y: 50 }, 'unknown'));
    expect(addCrops).not.toHaveBeenCalled();
  });

  it('clears the preview and resets the palette', () => {
    const { result } = setup();
    act(() => result.current.dragPalettePlant(plant));
    act(() => result.current.updateDropPreview({ x: 50, y: 50 }));
    act(() => result.current.clearPreview());
    expect(result.current.preview).toBeNull();
    act(() => result.current.selectPalettePlant(plant));
    act(() => result.current.resetPalette());
    expect(result.current.activePlantId).toBeNull();
    expect(result.current.preview).toBeNull();
  });
});

describe('useLayoutPalettePlacement in a seedbed', () => {
  const seedbed: ResolvedBed = { ...bed, bedType: SEEDBED_TYPE };
  const sown = buildCropPlacementItem({
    id: 'sown',
    bedId: 'bed-a',
    position: { x: 50, y: 50 },
    vitalRadius: 20
  });

  function setupSeedbed() {
    const addCrops = vi.fn(() => ['new-crop']);
    const onAnnounceError = vi.fn();
    const utils = renderHook(() =>
      useLayoutPalettePlacement({
        beds: [seedbed],
        evaluateStored: (target, stored, vitalRadius) =>
          evaluateStoredPlacement(target, stored, vitalRadius, [sown]),
        addCrops,
        onAnnounceError,
        onClearSelection: vi.fn(),
        sowingDay: '2026-12-04'
      })
    );
    act(() => utils.result.current.dragPalettePlant(plant));
    return { ...utils, addCrops, onAnnounceError };
  }

  it('previews a position inside the spacing of another plant as valid', () => {
    const { result } = setupSeedbed();

    act(() => result.current.updateDropPreview({ x: 55, y: 50 }));

    expect(result.current.preview).toMatchObject({
      hasCollision: false,
      isOutOfBounds: false
    });
  });

  it('refuses the exact point of another plant', () => {
    const { result, addCrops, onAnnounceError } = setupSeedbed();

    act(() => result.current.updateDropPreview({ x: 50, y: 50 }));
    expect(result.current.preview?.hasCollision).toBe(true);

    act(() => result.current.dropPlant({ x: 50, y: 50 }, plant.id));

    expect(addCrops).not.toHaveBeenCalled();
    expect(onAnnounceError).toHaveBeenCalledWith(
      'Ya hay un cultivo en ese punto.'
    );
  });

  it('delegates to placeHole in a seedbed on every drop', () => {
    const placeHole = vi.fn();
    const addCrops = vi.fn(() => ['new-crop']);
    const seedbedBed: ResolvedBed = {
      ...bed,
      id: 'seedbed-1',
      bedType: SEEDBED_TYPE
    };
    const { result } = renderHook(() =>
      useLayoutPalettePlacement({
        beds: [seedbedBed],
        evaluateStored: () => ({ hasCollision: false, isOutOfBounds: false }),
        addCrops,
        placeHole,
        onAnnounceError: vi.fn(),
        onClearSelection: vi.fn(),
        sowingDay: '2026-12-04'
      })
    );

    act(() => result.current.selectPalettePlant(plant));
    act(() => result.current.dropPlant({ x: 50, y: 50 }, plant.id));

    expect(placeHole).toHaveBeenCalledTimes(1);
    expect(addCrops).not.toHaveBeenCalled();

    act(() => result.current.dropPlant({ x: 60, y: 60 }, plant.id));

    expect(placeHole).toHaveBeenCalledTimes(2);
    expect(addCrops).not.toHaveBeenCalled();
  });

  it('calls addCrops in a normal bed on every drop', () => {
    const placeHole = vi.fn();
    const addCrops = vi.fn(() => ['new-crop']);
    const inGroundBed: ResolvedBed = {
      ...bed,
      id: 'ground-1',
      bedType: 'in_ground'
    };
    const { result } = renderHook(() =>
      useLayoutPalettePlacement({
        beds: [inGroundBed],
        evaluateStored: () => ({ hasCollision: false, isOutOfBounds: false }),
        addCrops,
        placeHole,
        onAnnounceError: vi.fn(),
        onClearSelection: vi.fn(),
        sowingDay: '2026-12-04'
      })
    );

    act(() => result.current.selectPalettePlant(plant));
    act(() => result.current.dropPlant({ x: 50, y: 50 }, plant.id));

    expect(addCrops).toHaveBeenCalledTimes(1);
    expect(placeHole).not.toHaveBeenCalled();

    act(() => result.current.dropPlant({ x: 60, y: 60 }, plant.id));

    expect(addCrops).toHaveBeenCalledTimes(2);
    expect(placeHole).not.toHaveBeenCalled();
  });
});
