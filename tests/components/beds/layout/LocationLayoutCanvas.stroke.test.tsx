import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import LocationLayoutCanvas from '../../../../src/components/beds/layout/LocationLayoutCanvas';
import {
  LAYOUT_MODES,
  type ResolvedBed
} from '../../../../src/components/beds/layout/utils/layoutTypes';
import { useBedViewport } from '../../../../src/components/beds/visualizer/hooks/useBedViewport';
import '../../../../src/i18n/messages/seeds';
import {
  PLANTING_TOOLS,
  type PlantingToolMode
} from '../../../../src/types/PlantInstance/brushSelectionTypes';
import { buildResolvedBed } from '../../../fixtures/layoutTouchFixtures';
import { buildCropPlacementItem } from '../../../fixtures/plantInstances/buildPlantInstance';
import {
  restoreCanvasGeometry,
  stubIdentityCanvasGeometry
} from '../../../test-utils/identityCanvasGeometry';
import {
  layoutCanvas,
  mousePointer
} from '../../../test-utils/layoutCursorPreviewPage';
import {
  restorePointerCapture,
  stubPointerCapture
} from '../../../test-utils/pointerCapture';

const BED = buildResolvedBed({
  id: 'bed-1',
  name: 'Suelo',
  width: 100,
  height: 100,
  position: { x: 0, y: 0 },
  rotation: 0
});
const OTHER_BED = buildResolvedBed({
  id: 'bed-2',
  name: 'Arriate',
  width: 100,
  height: 100,
  position: { x: 200, y: 0 },
  rotation: 0
});
const CROP = buildCropPlacementItem({
  id: 'crop-1',
  bedId: BED.id,
  commonName: 'Tomate',
  position: { x: 50, y: 50 },
  vitalRadius: 10
});

const handlers = {
  onBrushPointerDown: vi.fn(),
  onBrushPointerUp: vi.fn(),
  onBrushPointerCancel: vi.fn(),
  onCropSelect: vi.fn(),
  onSelectBed: vi.fn()
};

function CanvasWithCrop({
  capturesStroke,
  destination,
  toolMode = PLANTING_TOOLS.brush
}: {
  readonly capturesStroke?: boolean;
  readonly destination?: ResolvedBed;
  readonly toolMode?: PlantingToolMode;
}) {
  return (
    <LocationLayoutCanvas
      beds={[BED, OTHER_BED]}
      viewBox="0 0 400 400"
      label="Plano a escala"
      mode={LAYOUT_MODES.plants}
      toolMode={toolMode}
      selectedId={destination?.id ?? BED.id}
      cropsByBed={new Map([[BED.id, [CROP]]])}
      viewport={useBedViewport()}
      onBedMove={vi.fn()}
      capturesStroke={capturesStroke}
      transplantPlacement={
        destination && {
          bed: destination,
          placed: [],
          directrix: null,
          candidates: []
        }
      }
      {...handlers}
    />
  );
}

const ON_BED = mousePointer({ clientX: 20, clientY: 20, buttons: 1 });
const ON_CROP = mousePointer({ clientX: 50, clientY: 50, buttons: 1 });

function crop(): HTMLElement {
  return screen.getByRole('button', { name: /^Tomate/ });
}

function capturingElements(): readonly unknown[] {
  return vi.mocked(Element.prototype.setPointerCapture).mock.contexts;
}

beforeEach(() => {
  vi.clearAllMocks();
  stubPointerCapture();
  stubIdentityCanvasGeometry();
});

afterEach(() => {
  restorePointerCapture();
  restoreCanvasGeometry();
});

describe('LocationLayoutCanvas - capturing the stroke', () => {
  it('captures the pointer of the stroke in the plan', () => {
    render(<CanvasWithCrop capturesStroke />);

    fireEvent.pointerDown(layoutCanvas(), ON_BED);

    expect(capturingElements()).toEqual([layoutCanvas()]);
  });

  it('starts the stroke on a crop without selecting it', () => {
    render(<CanvasWithCrop capturesStroke />);

    fireEvent.pointerDown(crop(), ON_CROP);
    fireEvent.pointerUp(crop(), ON_CROP);
    fireEvent.click(crop(), ON_CROP);

    expect(handlers.onBrushPointerDown).toHaveBeenCalledExactlyOnceWith({
      x: 50,
      y: 50
    });
    expect(capturingElements()).toEqual([layoutCanvas()]);
    expect(handlers.onCropSelect).not.toHaveBeenCalled();
  });

  it('cancels the stroke when the system takes the pointer', () => {
    render(<CanvasWithCrop capturesStroke />);
    fireEvent.pointerDown(layoutCanvas(), ON_BED);

    fireEvent.pointerCancel(layoutCanvas(), ON_BED);

    expect(handlers.onBrushPointerCancel).toHaveBeenCalledTimes(1);
    expect(handlers.onBrushPointerUp).not.toHaveBeenCalled();
  });

  it('keeps the pointer free on the bed by default', () => {
    render(<CanvasWithCrop />);

    fireEvent.pointerDown(layoutCanvas(), ON_BED);

    expect(handlers.onBrushPointerDown).toHaveBeenCalledTimes(1);
    expect(capturingElements()).toEqual([]);
  });

  it('starts the stroke on a crop by default', () => {
    render(<CanvasWithCrop />);

    fireEvent.pointerDown(crop(), ON_CROP);

    expect(handlers.onBrushPointerDown).toHaveBeenCalledTimes(1);
    expect(capturingElements()).toEqual([]);
  });
});

describe('LocationLayoutCanvas - pressing a crop during a transplant', () => {
  it('places in the destination bed from the point of the crop', () => {
    render(<CanvasWithCrop destination={BED} />);

    fireEvent.pointerDown(crop(), ON_CROP);

    expect(handlers.onBrushPointerDown).toHaveBeenCalledExactlyOnceWith({
      x: 50,
      y: 50
    });
    expect(handlers.onCropSelect).not.toHaveBeenCalled();
  });

  it('does nothing in the other beds', () => {
    render(<CanvasWithCrop destination={OTHER_BED} />);

    fireEvent.pointerDown(crop(), ON_CROP);
    fireEvent.pointerUp(crop(), ON_CROP);
    fireEvent.click(crop(), ON_CROP);

    expect(handlers.onBrushPointerDown).not.toHaveBeenCalled();
    expect(handlers.onCropSelect).not.toHaveBeenCalled();
    expect(handlers.onSelectBed).not.toHaveBeenCalled();
  });
});

describe('LocationLayoutCanvas - cursor of the tool', () => {
  it.each([
    [PLANTING_TOOLS.brush, true],
    [PLANTING_TOOLS.select, false]
  ])(
    'shows the drawing cursor over the beds with %s: %s',
    (toolMode, isDrawingCursor) => {
      render(<CanvasWithCrop toolMode={toolMode} />);

      const hasDrawingCursor = layoutCanvas().classList.contains(
        'location-layout-canvas__svg--brushing'
      );

      expect(hasDrawingCursor).toBe(isDrawingCursor);
    }
  );
});
