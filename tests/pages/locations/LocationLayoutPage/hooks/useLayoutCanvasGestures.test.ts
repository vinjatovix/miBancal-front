import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { calculateDirectrix } from '../../../../../src/components/beds/visualizer/utils/brushGeometry';
import { useLayoutCanvasGestures } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useLayoutCanvasGestures';
import { PLANTING_TOOLS } from '../../../../../src/types/PlantInstance/brushSelectionTypes';
import { buildUnplacedStrokeState } from '../../../../fixtures/layoutInteractionFixtures';

const POINT = { x: 10, y: 20 };
const HOVER = { global: POINT };
const PREVIEW = {
  directrix: calculateDirectrix(POINT, POINT),
  candidates: [
    {
      position: POINT,
      vitalRadius: 5,
      isValid: true,
      rowIndex: 0,
      itemIndex: 0
    }
  ]
};
const CASES = { stroke: 'stroke', transplant: 'transplant' } as const;
type Case = (typeof CASES)[keyof typeof CASES];

const unplacedStroke = {
  bedId: 'bed-1',
  down: vi.fn(),
  move: vi.fn(),
  up: vi.fn(),
  cancel: vi.fn(),
  hover: vi.fn()
};
const placingGesture = {
  pointerDown: vi.fn(),
  pointerMove: vi.fn(),
  pointerUp: vi.fn(),
  cancel: vi.fn(),
  hover: vi.fn()
};
const clearCursor = vi.fn();

function gesturesDuring(
  active: Case | null,
  preview: typeof PREVIEW | null = PREVIEW
) {
  const surfaces = {
    unplacedStroke: {
      ...unplacedStroke,
      preview,
      isActive: active === CASES.stroke
    },
    transplant: {
      isPlacing: active === CASES.transplant,
      layer: { bed: { id: 'bed-3' } },
      draft: null,
      placingGesture
    }
  } as never;
  const { result } = renderHook(() =>
    useLayoutCanvasGestures(
      surfaces,
      undefined,
      clearCursor,
      buildUnplacedStrokeState()
    )
  );
  return result.current;
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('useLayoutCanvasGestures with marked crops', () => {
  it('sends the pointer to the stroke', () => {
    const gestures = gesturesDuring(CASES.stroke);

    gestures.onBrushPointerDown?.(POINT);
    gestures.onBrushPointerMove?.({ x: 30, y: 20 });
    gestures.onBrushPointerUp?.();

    expect(unplacedStroke.down).toHaveBeenCalledExactlyOnceWith(POINT);
    expect(unplacedStroke.move).toHaveBeenCalledExactlyOnceWith({
      x: 30,
      y: 20
    });
    expect(unplacedStroke.up).toHaveBeenCalledTimes(1);
  });

  it('draws the preview of the distribution in the active bed', () => {
    expect(gesturesDuring(CASES.stroke)).toMatchObject({
      brushBedId: 'bed-1',
      brushDirectrix: PREVIEW.directrix,
      brushCandidates: PREVIEW.candidates,
      isBrushDrawing: true
    });
  });

  it('draws nothing without a preview', () => {
    expect(gesturesDuring(CASES.stroke, null)).toMatchObject({
      brushDirectrix: null,
      brushCandidates: [],
      isBrushDrawing: false
    });
  });

  it('moves the preview with the pointer and clears the one of the brush', () => {
    gesturesDuring(CASES.stroke).onPointerHover?.(HOVER);

    expect(unplacedStroke.hover).toHaveBeenCalledExactlyOnceWith(HOVER);
    expect(clearCursor).toHaveBeenCalledTimes(1);
  });

  it('captures the stroke and cancels it when the system does', () => {
    const gestures = gesturesDuring(CASES.stroke);

    gestures.onBrushPointerCancel?.();

    expect(gestures.capturesStroke).toBe(true);
    expect(unplacedStroke.cancel).toHaveBeenCalledTimes(1);
  });

  it.each([
    'toolMode',
    'selectedId',
    'onSelectBed',
    'onCropSelect',
    'onCropClick'
  ])('leaves %s to the brush', (prop) => {
    expect(gesturesDuring(CASES.stroke)).not.toHaveProperty(prop);
  });
});

describe('useLayoutCanvasGestures during a transplant', () => {
  it('sends the pointer to the transplant', () => {
    const gestures = gesturesDuring(CASES.transplant);

    gestures.onBrushPointerDown?.(POINT);
    gestures.onBrushPointerUp?.();

    expect(gestures.toolMode).toBe(PLANTING_TOOLS.brush);
    expect(gestures.selectedId).toBe('bed-3');
    expect(placingGesture.pointerDown).toHaveBeenCalledExactlyOnceWith(POINT);
    expect(placingGesture.pointerUp).toHaveBeenCalledTimes(1);
    expect(gestures).not.toHaveProperty('isBrushDrawing');
    expect(gestures).not.toHaveProperty('brushCandidates');
  });

  it('moves the preview with the pointer and clears the one of the brush', () => {
    gesturesDuring(CASES.transplant).onPointerHover?.(HOVER);

    expect(placingGesture.hover).toHaveBeenCalledExactlyOnceWith(HOVER);
    expect(clearCursor).toHaveBeenCalledTimes(1);
  });

  it('captures the stroke and cancels it when the system does', () => {
    const gestures = gesturesDuring(CASES.transplant);

    gestures.onBrushPointerCancel?.();

    expect(gestures.capturesStroke).toBe(true);
    expect(placingGesture.cancel).toHaveBeenCalledTimes(1);
    expect(unplacedStroke.cancel).not.toHaveBeenCalled();
    expect(placingGesture.pointerUp).not.toHaveBeenCalled();
  });
});

it('overrides nothing at rest', () => {
  expect(gesturesDuring(null)).not.toHaveProperty('onBrushPointerDown');
});
