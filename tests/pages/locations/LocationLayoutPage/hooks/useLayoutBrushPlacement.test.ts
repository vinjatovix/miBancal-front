import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { BRUSH_PATTERNS } from '../../../../../src/types/PlantInstance/brushSelectionTypes';
import '../../../../../src/i18n/messages/beds';

import { useLayoutBrushPlacement } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useLayoutBrushPlacement';
import { SEEDBED_TYPE } from '../../../../../src/types/Bed/Bed';
import type { ResolvedBed } from '../../../../../src/components/beds/layout/utils/layoutTypes';
import type { CropPlacementItem } from '../../../../../src/types/PlantInstance/plantPlacementTypes';
import { CROP_ORIGINS } from '../../../../../src/shared/utils/cropOrigin';
import { useNewCropOrigin } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useNewCropOrigin';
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
    sowingDay: '2026-12-04',
    ...overrides
  };
  const utils = renderHook((props: Params) => useLayoutBrushPlacement(props), {
    initialProps: params
  });
  return {
    ...utils,
    params,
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
    expect(result.current.brushPattern).toBe(BRUSH_PATTERNS.singleRow);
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

  it('warns without an error when brushing without an active plant', () => {
    const { result, onAnnounceWarning, onAnnounceError } = setup({
      activePlant: null
    });
    act(() => result.current.handlePointerDown({ x: 10, y: 50 }));
    expect(onAnnounceWarning).toHaveBeenCalledExactlyOnceWith(
      'Elige primero una planta del catálogo'
    );
    expect(onAnnounceError).not.toHaveBeenCalled();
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
    act(() => result.current.setBrushPattern(BRUSH_PATTERNS.individual));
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
    expect(onAnnounceSuccess).toHaveBeenCalledExactlyOnceWith(
      `Se colocaron ${addCrops.mock.calls[0][0].length} plantas`
    );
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
    const total = result.current.candidates.length;
    act(() => result.current.handlePointerUp());
    const planted = addCrops.mock.calls[0][0].length;
    expect(onAnnounceWarning).toHaveBeenCalledExactlyOnceWith(
      `Se colocaron ${planted} de ${total} plantas; ${total - planted} omitidas por colisión o desbordamiento`
    );
  });

  it('cancels a stroke on pointer up when there is nothing drawn', () => {
    const { result, addCrops } = setup();
    act(() => result.current.handlePointerUp());
    expect(addCrops).not.toHaveBeenCalled();
    expect(result.current.isDrawing).toBe(false);
  });

  it('switches the brush pattern and still generates candidates', () => {
    const { result } = setup();
    act(() => result.current.setBrushPattern(BRUSH_PATTERNS.doubleRow));
    drawStroke(result);
    expect(result.current.candidates.length).toBeGreaterThan(0);
    act(() => result.current.setBrushPattern(BRUSH_PATTERNS.staggeredTriangle));
    expect(result.current.candidates.length).toBeGreaterThan(0);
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
  const seedbed: ResolvedBed = { ...bed, bedType: SEEDBED_TYPE };
  const sown = buildCropPlacementItem({
    id: 'sown',
    bedId: 'bed-a',
    position: { x: 85, y: 50 },
    vitalRadius: 10
  });

  it('turns a row pattern into individual when the active bed is a seedbed', () => {
    const { result } = setup({ beds: [seedbed], activeBedId: 'bed-a' });

    expect(result.current.brushPattern).toBe(BRUSH_PATTERNS.individual);
  });

  it('keeps the row pattern in a bed in the ground', () => {
    const { result } = setup({ activeBedId: 'bed-a' });

    expect(result.current.brushPattern).toBe(BRUSH_PATTERNS.singleRow);
  });

  it('turns a row pattern into individual in the only placed seedbed when nothing is selected', () => {
    const { result } = setup({ beds: [seedbed], activeBedId: null });

    expect(result.current.brushPattern).toBe(BRUSH_PATTERNS.individual);
  });

  it('restores the row pattern when the active bed goes from a seedbed back to a bed in the ground', () => {
    const { result, rerender, params } = setup({ activeBedId: 'bed-a' });

    rerender({ ...params, beds: [seedbed] });
    expect(result.current.brushPattern).toBe(BRUSH_PATTERNS.individual);

    rerender({ ...params, beds: [bed] });
    expect(result.current.brushPattern).toBe(BRUSH_PATTERNS.singleRow);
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

describe('useLayoutBrushPlacement with the origin of the new crops', () => {
  const DAY = '2026-12-04';
  const seedbed: ResolvedBed = { ...bed, bedType: SEEDBED_TYPE };
  const FAR_BED: ResolvedBed = {
    ...bed,
    id: 'far-bed',
    position: { x: 5000, y: 5000 }
  };
  const SEEDBED_REASON =
    'Una semilla de un golpe no puede ser un plantón de vivero';
  const PLANTED_REQUIRED = 'Elige el día en que se plantó';

  function setupOrigin(strokeBed: ResolvedBed) {
    const addCrops = vi.fn();
    const placeHole = vi.fn().mockReturnValue(['seed-1']);
    const onAnnounceError = vi.fn();
    const onAnnounceWarning = vi.fn();
    const { result } = renderHook(() => {
      const origin = useNewCropOrigin({
        plant: { id: plant.id, name: 'Tomate' },
        activeBed: null,
        day: { sowingDay: DAY, today: DAY }
      });
      const brush = useLayoutBrushPlacement({
        isEnabled: true,
        beds: [strokeBed, FAR_BED],
        cropsByBed: new Map(),
        activePlant: plant,
        activeBedId: null,
        onAnnounceSuccess: vi.fn(),
        onAnnounceWarning,
        onAnnounceError,
        addCrops,
        placeHole,
        sowingDay: DAY,
        origin: origin.stroke
      });
      return { origin, brush };
    });
    const draw = () => {
      act(() => result.current.brush.handlePointerDown({ x: 10, y: 50 }));
      act(() => result.current.brush.handlePointerMove({ x: 90, y: 50 }));
      act(() => result.current.brush.handlePointerUp());
    };
    return {
      result,
      draw,
      addCrops,
      placeHole,
      onAnnounceError,
      onAnnounceWarning
    };
  }

  it('confirms the sowing in a seedbed without an active bed or a choice', () => {
    const { draw, placeHole } = setupOrigin(seedbed);

    draw();

    expect(placeHole).toHaveBeenCalledExactlyOnceWith(
      { x: 90, y: 50 },
      seedbed,
      expect.objectContaining({ origin: CROP_ORIGINS.seed })
    );
  });

  it('confirms no sowing in a bed in the ground without a choice', () => {
    const { draw, addCrops } = setupOrigin(bed);

    draw();

    expect(addCrops).toHaveBeenCalledOnce();
    addCrops.mock.calls[0][0].forEach((crop: object) =>
      expect(crop).not.toHaveProperty('sownHere')
    );
  });

  it('places the crops of a row as bought seedlings', () => {
    const { result, draw, addCrops } = setupOrigin(bed);
    act(() =>
      result.current.origin.control.onChange(CROP_ORIGINS.boughtSeedling)
    );
    act(() => result.current.origin.control.plantedDay.onChange(DAY));

    draw();

    expect(addCrops).toHaveBeenCalledOnce();
    addCrops.mock.calls[0][0].forEach((crop: object) =>
      expect(crop).toMatchObject({ boughtSeedling: { plantedAt: DAY } })
    );
  });

  it.each([
    ['a bought seedling in a seedbed', seedbed, DAY, SEEDBED_REASON],
    ['a bought seedling without its day', bed, '', PLANTED_REQUIRED]
  ])('places nothing and explains %s', (_label, strokeBed, day, reason) => {
    const {
      result,
      draw,
      addCrops,
      placeHole,
      onAnnounceError,
      onAnnounceWarning
    } = setupOrigin(strokeBed);
    act(() =>
      result.current.origin.control.onChange(CROP_ORIGINS.boughtSeedling)
    );
    act(() => result.current.origin.control.plantedDay.onChange(day));

    draw();

    expect(addCrops).not.toHaveBeenCalled();
    expect(placeHole).not.toHaveBeenCalled();
    expect(onAnnounceWarning).not.toHaveBeenCalled();
    expect(onAnnounceError).toHaveBeenCalledExactlyOnceWith(reason);
  });

  it('places nothing when the origin is blocked during the stroke', () => {
    const { result, addCrops, onAnnounceError } = setupOrigin(bed);
    act(() => result.current.brush.handlePointerDown({ x: 10, y: 50 }));
    act(() => result.current.brush.handlePointerMove({ x: 90, y: 50 }));

    act(() =>
      result.current.origin.control.onChange(CROP_ORIGINS.boughtSeedling)
    );
    act(() => result.current.brush.handlePointerUp());

    expect(addCrops).not.toHaveBeenCalled();
    expect(onAnnounceError).toHaveBeenCalledExactlyOnceWith(PLANTED_REQUIRED);
  });
});
