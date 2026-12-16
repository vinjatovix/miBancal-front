import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import '../../../../../src/i18n/messages/beds';

import { useLayoutBrushPlacement } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useLayoutBrushPlacement';
import type { ResolvedBed } from '../../../../../src/components/beds/layout/utils/layoutTypes';
import type { CropPlacementItem } from '../../../../../src/types/PlantInstance/plantPlacementTypes';
import { buildPlantListItem } from '../../../../fixtures/plants/buildPlantListItem';
import { buildCropPlacementItem } from '../../../../fixtures/plantInstances/buildPlantInstance';

const bed: ResolvedBed = {
  id: 'bed-a',
  name: 'Bancal A',
  width: 100,
  height: 100,
  shape: { kind: 'rectangle' },
  position: { x: 0, y: 0 },
  rotation: 0
};

const plant = buildPlantListItem({
  id: 'plant-1',
  traits: { ...buildPlantListItem().traits, spacingCm: { min: 20, max: 40 } }
});

type Params = Parameters<typeof useLayoutBrushPlacement>[0];

function setup(overrides: Partial<Params> = {}) {
  const onAnnounceSuccess = vi.fn();
  const onAnnounceWarning = vi.fn();
  const onAnnounceError = vi.fn();
  const addCrops = vi.fn();
  const params: Params = {
    isEnabled: true,
    beds: [bed],
    cropsByBed: new Map<string, readonly CropPlacementItem[]>(),
    activePlant: plant,
    activeBedId: null,
    onAnnounceSuccess,
    onAnnounceWarning,
    onAnnounceError,
    addCrops,
    ...overrides
  };
  const utils = renderHook((props: Params) => useLayoutBrushPlacement(props), {
    initialProps: params
  });
  return {
    ...utils,
    onAnnounceSuccess,
    onAnnounceWarning,
    onAnnounceError,
    addCrops
  };
}

function drawStroke(result: {
  current: ReturnType<typeof useLayoutBrushPlacement>;
}) {
  act(() => result.current.handlePointerDown({ x: 10, y: 50 }));
  act(() => result.current.handlePointerMove({ x: 90, y: 50 }));
}

describe('useLayoutBrushPlacement', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('starts idle with a default pattern', () => {
    const { result } = setup();
    expect(result.current.isDrawing).toBe(false);
    expect(result.current.brushPattern).toBe('single-row');
    expect(result.current.directrix).toBeNull();
    expect(result.current.candidates).toEqual([]);
  });

  it('ignores a pointer down while disabled', () => {
    const { result } = setup({ isEnabled: false });
    act(() => result.current.handlePointerDown({ x: 10, y: 50 }));
    expect(result.current.isDrawing).toBe(false);
  });

  it('ignores a pointer down outside any bed', () => {
    const { result } = setup();
    act(() => result.current.handlePointerDown({ x: 500, y: 500 }));
    expect(result.current.isDrawing).toBe(false);
  });

  it('ignores a pointer down on a non-active bed', () => {
    const { result } = setup({ activeBedId: 'other-bed' });
    act(() => result.current.handlePointerDown({ x: 10, y: 50 }));
    expect(result.current.isDrawing).toBe(false);
  });

  it('announces an error when brushing without an active plant', () => {
    const { result, onAnnounceError } = setup({ activePlant: null });
    act(() => result.current.handlePointerDown({ x: 10, y: 50 }));
    expect(onAnnounceError).toHaveBeenCalledTimes(1);
    expect(result.current.isDrawing).toBe(false);
  });

  it('draws a stroke and computes candidates', () => {
    const { result } = setup();
    drawStroke(result);
    expect(result.current.isDrawing).toBe(true);
    expect(result.current.strokeBedId).toBe('bed-a');
    expect(result.current.directrix).not.toBeNull();
    expect(result.current.candidates.length).toBeGreaterThan(0);
  });

  it('computes a single position when pattern is individual', () => {
    const { result } = setup();
    act(() => result.current.setBrushPattern('individual'));
    drawStroke(result);
    expect(result.current.candidates).toHaveLength(1);
  });

  it('ignores pointer moves when not drawing', () => {
    const { result } = setup();
    act(() => result.current.handlePointerMove({ x: 90, y: 50 }));
    expect(result.current.directrix).toBeNull();
  });

  it('plants all candidates and announces success on pointer up', () => {
    const { result, addCrops, onAnnounceSuccess } = setup();
    drawStroke(result);
    act(() => result.current.handlePointerUp());
    expect(addCrops).toHaveBeenCalledTimes(1);
    expect(onAnnounceSuccess).toHaveBeenCalledTimes(1);
    expect(result.current.isDrawing).toBe(false);
  });

  it('warns with a summary when some candidates are omitted', () => {
    const existing = buildCropPlacementItem({
      id: 'existing',
      bedId: 'bed-a',
      position: { x: 31, y: 50 },
      vitalRadius: 10
    });
    const { result, addCrops, onAnnounceWarning } = setup({
      cropsByBed: new Map([['bed-a', [existing]]])
    });
    drawStroke(result);
    act(() => result.current.handlePointerUp());
    expect(addCrops).toHaveBeenCalledTimes(1);
    expect(onAnnounceWarning).toHaveBeenCalledTimes(1);
  });

  it('cancels a stroke on pointer up when there is nothing drawn', () => {
    const { result, addCrops } = setup();
    act(() => result.current.handlePointerUp());
    expect(addCrops).not.toHaveBeenCalled();
    expect(result.current.isDrawing).toBe(false);
  });

  it('switches the brush pattern and still generates candidates', () => {
    const { result } = setup();
    act(() => result.current.setBrushPattern('double-row'));
    drawStroke(result);
    expect(result.current.candidates.length).toBeGreaterThan(0);
    act(() => result.current.setBrushPattern('staggered-triangle'));
    expect(result.current.candidates.length).toBeGreaterThan(0);
  });

  it('cancels the stroke when Escape is pressed', () => {
    const { result } = setup();
    drawStroke(result);
    expect(result.current.isDrawing).toBe(true);
    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    });
    expect(result.current.isDrawing).toBe(false);
  });

  it('cancels the stroke explicitly', () => {
    const { result } = setup();
    drawStroke(result);
    act(() => result.current.cancelStroke());
    expect(result.current.isDrawing).toBe(false);
    expect(result.current.strokeBedId).toBeNull();
  });

  it.each(['harvested', 'dead'] as const)(
    'treats a %s crop as an obstacle in the preview and on confirm',
    (growthStatus) => {
      const terminal = buildCropPlacementItem({
        id: 'terminal',
        bedId: 'bed-a',
        position: { x: 31, y: 50 },
        vitalRadius: 10,
        growthStatus
      });
      const { result, addCrops } = setup({
        cropsByBed: new Map([['bed-a', [terminal]]])
      });
      drawStroke(result);
      const total = result.current.candidates.length;
      const valid = result.current.candidates.filter(
        (candidate) => candidate.isValid
      ).length;

      expect(valid).toBeLessThan(total);

      act(() => result.current.handlePointerUp());

      expect(addCrops.mock.calls[0][0]).toHaveLength(valid);
    }
  );
});

describe('useLayoutBrushPlacement in a seedbed', () => {
  const seedbed: ResolvedBed = { ...bed, bedType: 'seedbed' };
  const sown = buildCropPlacementItem({
    id: 'sown',
    bedId: 'bed-a',
    position: { x: 85, y: 50 },
    vitalRadius: 10
  });

  it('turns a row pattern into individual when the active bed is a seedbed', () => {
    const { result } = setup({ beds: [seedbed], activeBedId: 'bed-a' });

    expect(result.current.brushPattern).toBe('individual');
  });

  it('keeps the row pattern in a bed in the ground', () => {
    const { result } = setup({ activeBedId: 'bed-a' });

    expect(result.current.brushPattern).toBe('single-row');
  });

  it('turns a row pattern into individual in the only placed seedbed when nothing is selected', () => {
    const { result } = setup({ beds: [seedbed], activeBedId: null });

    expect(result.current.brushPattern).toBe('individual');
  });

  it('restores the row pattern when the active bed goes from a seedbed back to a bed in the ground', () => {
    const { result, rerender } = setup({ activeBedId: 'bed-a' });
    const params = (beds: readonly ResolvedBed[]): Params => ({
      isEnabled: true,
      beds,
      cropsByBed: new Map<string, readonly CropPlacementItem[]>(),
      activePlant: plant,
      activeBedId: 'bed-a',
      onAnnounceSuccess: vi.fn(),
      onAnnounceWarning: vi.fn(),
      onAnnounceError: vi.fn(),
      addCrops: vi.fn()
    });

    rerender(params([seedbed]));
    expect(result.current.brushPattern).toBe('individual');

    rerender(params([bed]));
    expect(result.current.brushPattern).toBe('single-row');
  });

  it('places one plant inside the spacing of another when a stroke starts in a seedbed', () => {
    const { result, addCrops } = setup({
      beds: [seedbed],
      cropsByBed: new Map([['bed-a', [sown]]])
    });

    drawStroke(result);
    act(() => result.current.handlePointerUp());

    expect(addCrops).toHaveBeenCalledTimes(1);
    expect(addCrops.mock.calls[0][0]).toEqual([
      expect.objectContaining({ position: { x: 90, y: 50 } })
    ]);
  });

  it('delegates to placeHole for each candidate center when stroke is in a seedbed', () => {
    const placeHole = vi.fn().mockReturnValue(['id-1']);
    const addCrops = vi.fn();
    const { result } = setup({
      beds: [seedbed],
      placeHole,
      addCrops
    });

    drawStroke(result);
    act(() => result.current.handlePointerUp());

    expect(placeHole).toHaveBeenCalled();
    expect(addCrops).not.toHaveBeenCalled();
  });

  it.each([
    [['id-1', 'id-2', 'id-3'], 'Se colocaron 3 plantas'],
    [['id-1'], 'Se colocó 1 planta']
  ])('announces the seeds sown, not the holes: %s', (ids, message) => {
    const { result, onAnnounceSuccess } = setup({
      beds: [seedbed],
      placeHole: vi.fn().mockReturnValue(ids)
    });

    drawStroke(result);
    act(() => result.current.handlePointerUp());

    expect(onAnnounceSuccess).toHaveBeenCalledWith(message);
  });
});
