import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import LocationLayoutCanvas, {
  type LocationLayoutCanvasProps
} from '../../../../src/components/beds/layout/LocationLayoutCanvas';
import { LAYOUT_MODES } from '../../../../src/components/beds/layout/utils/layoutTypes';
import type { ActiveAssociationLink } from '../../../../src/components/beds/associations/types/cropAssociationTypes';
import type { BedViewportState } from '../../../../src/components/beds/visualizer/hooks/useBedViewport';
import {
  PLANTING_TOOLS,
  type CursorPreview
} from '../../../../src/types/PlantInstance/brushSelectionTypes';
import '../../../../src/i18n/messages/beds';
import '../../../../src/i18n/messages/seeds';
import {
  buildCropPlacement,
  buildCropsByBed,
  buildResolvedBed
} from '../../../fixtures/layoutTouchFixtures';
import { buildPlantRelation } from '../../../fixtures/plantRelations/buildPlantRelation';
import {
  restoreCanvasGeometry,
  stubIdentityCanvasGeometry
} from '../../../test-utils/identityCanvasGeometry';

const BED = buildResolvedBed({ position: { x: 0, y: 0 } });

const CROPS = buildCropsByBed([
  buildCropPlacement({ position: { x: 60, y: 120 } })
]);

const CURSOR_PREVIEW: CursorPreview = {
  bedId: BED.id,
  items: [
    {
      id: 'cursor-preview-0',
      local: { x: 30, y: 30 },
      vitalRadius: 10,
      commonName: 'Tomate',
      hasCollision: false,
      isOutOfBounds: false
    }
  ]
};

const LINK: ActiveAssociationLink = {
  id: 'link-1',
  cropA: {
    id: 'crop-1',
    plantId: 'plant-a',
    bedId: BED.id,
    commonName: 'Tomate',
    x: 60,
    y: 120,
    vitalRadius: 20
  },
  cropB: {
    id: 'cursor-preview-bed-1-0',
    plantId: 'plant-b',
    bedId: BED.id,
    commonName: 'Albahaca',
    x: 30,
    y: 30,
    vitalRadius: 10
  },
  distanceCm: 96,
  effectiveReachCm: 120,
  scope: 'intra_bed',
  relations: [buildPlantRelation({ type: 'beneficial' })],
  visualPolarity: 'beneficial',
  isWarningPriority: false,
  midpoint: { x: 45, y: 75 }
};

function buildViewport(): BedViewportState {
  return {
    zoom: 1,
    panX: 0,
    panY: 0,
    isDragging: false,
    zoomPercent: 100,
    zoomIn: vi.fn(),
    zoomOut: vi.fn(),
    resetZoom: vi.fn(),
    fitToBounds: vi.fn(),
    panBy: vi.fn(),
    animateTo: vi.fn(),
    onPointerDown: vi.fn(),
    onPointerMove: vi.fn(),
    onPointerUp: vi.fn(),
    onWheel: vi.fn(),
    setMaxZoom: vi.fn()
  };
}

function renderCanvas(overrides: Partial<LocationLayoutCanvasProps> = {}) {
  const onPointerHover = vi.fn();
  const utils = render(
    <LocationLayoutCanvas
      beds={[BED]}
      viewBox="0 0 400 400"
      label="Layout"
      mode={LAYOUT_MODES.plants}
      toolMode={PLANTING_TOOLS.brush}
      viewport={buildViewport()}
      cropsByBed={CROPS}
      onPointerHover={onPointerHover}
      {...overrides}
    />
  );
  return { ...utils, onPointerHover };
}

function surface(): Element {
  return screen.getByRole('graphics-document');
}

const MOUSE_MOVE = {
  pointerId: 1,
  pointerType: 'mouse',
  buttons: 0,
  clientX: 30,
  clientY: 40
};

describe('LocationLayoutCanvas pointer hover', () => {
  beforeEach(() => {
    stubIdentityCanvasGeometry();
  });

  afterEach(() => {
    restoreCanvasGeometry();
  });

  it('emits the hover of a mouse without buttons', () => {
    const { onPointerHover } = renderCanvas();

    fireEvent.pointerMove(surface(), MOUSE_MOVE);

    expect(onPointerHover).toHaveBeenLastCalledWith({
      global: { x: 30, y: 40 },
      isOverCrop: false
    });
  });

  it('flags a mouse over a crop node', () => {
    const { container, onPointerHover } = renderCanvas();
    const node = container.querySelector('.location-placement-layer__node');
    expect(node).not.toBeNull();

    fireEvent.pointerMove(node as Element, MOUSE_MOVE);

    expect(onPointerHover).toHaveBeenLastCalledWith({
      global: { x: 30, y: 40 },
      isOverCrop: true
    });
  });

  it('clears the hover for a touch pointer', () => {
    const { onPointerHover } = renderCanvas();

    fireEvent.pointerMove(surface(), { ...MOUSE_MOVE, pointerType: 'touch' });

    expect(onPointerHover).toHaveBeenLastCalledWith(null);
  });

  it('clears the hover when the pointer leaves the canvas', () => {
    const { onPointerHover } = renderCanvas();
    fireEvent.pointerMove(surface(), MOUSE_MOVE);

    fireEvent.pointerLeave(surface(), MOUSE_MOVE);

    expect(onPointerHover).toHaveBeenLastCalledWith(null);
  });

  it('emits the hover again when the mouse button is released', () => {
    const { onPointerHover } = renderCanvas();
    fireEvent.pointerMove(surface(), { ...MOUSE_MOVE, buttons: 1 });
    expect(onPointerHover).toHaveBeenLastCalledWith(null);

    fireEvent.pointerUp(surface(), MOUSE_MOVE);

    expect(onPointerHover).toHaveBeenLastCalledWith({
      global: { x: 30, y: 40 },
      isOverCrop: false
    });
  });

  it('does not emit outside the planting mode', () => {
    const { onPointerHover } = renderCanvas({ mode: LAYOUT_MODES.read });

    fireEvent.pointerMove(surface(), MOUSE_MOVE);

    expect(onPointerHover).not.toHaveBeenCalled();
  });

  it('draws the cursor preview in the planting mode', () => {
    const { container } = renderCanvas({ cursorPreview: CURSOR_PREVIEW });

    expect(
      container.querySelector('.location-cursor-preview-layer')
    ).not.toBeNull();
  });

  it('hides the cursor preview in the position mode', () => {
    const { container } = renderCanvas({
      mode: LAYOUT_MODES.position,
      cursorPreview: CURSOR_PREVIEW
    });

    expect(
      container.querySelector('.location-cursor-preview-layer')
    ).toBeNull();
  });

  it.each([
    [true, 1],
    [false, 0]
  ])(
    'follows the associations switch %s in the planting mode',
    (showAssociations, count) => {
      const { container } = renderCanvas({
        associationLinks: [LINK],
        showAssociations
      });

      expect(
        container.querySelectorAll('.location-associations-layer')
      ).toHaveLength(count);
    }
  );
});
