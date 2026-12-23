import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { SEEDBED_TYPE } from '../../../../src/types/Bed/Bed';
import LocationLayoutCanvas from '../../../../src/components/beds/layout/LocationLayoutCanvas';
import {
  PLANTING_TOOLS,
  type PlantingToolMode
} from '../../../../src/types/PlantInstance/brushSelectionTypes';
import type { BedViewportState } from '../../../../src/components/beds/visualizer/hooks/useBedViewport';
import {
  LAYOUT_MODES,
  type ResolvedBed,
  type ResolvedGreenhouse
} from '../../../../src/components/beds/layout/utils/layoutTypes';
import '../../../../src/i18n/messages/seeds';
import { buildCropPlacementItem } from '../../../fixtures/plantInstances/buildPlantInstance';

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

const BEDS: readonly ResolvedBed[] = [
  {
    id: 'bed-1',
    name: 'Tomates',
    width: 100,
    height: 50,
    shape: { kind: 'rectangle' },
    position: { x: 0, y: 0 },
    rotation: 0
  },
  {
    id: 'bed-2',
    name: 'Lechugas',
    width: 80,
    height: 80,
    shape: { kind: 'rectangle' },
    position: { x: 200, y: 200 },
    rotation: 0
  }
];

function useIdentityScreenCoordinates(): void {
  const originalDOMPoint = globalThis.DOMPoint;

  beforeEach(() => {
    class IdentityDOMPoint {
      x: number;
      y: number;
      constructor(x = 0, y = 0) {
        this.x = x;
        this.y = y;
      }
      matrixTransform(): { x: number; y: number } {
        return { x: this.x, y: this.y };
      }
    }
    globalThis.DOMPoint = IdentityDOMPoint as unknown as typeof DOMPoint;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (SVGElement.prototype as any).getScreenCTM = () => ({
      inverse: () => ({})
    });
  });

  afterEach(() => {
    globalThis.DOMPoint = originalDOMPoint;
  });
}

describe('LocationLayoutCanvas mouse non-regression', () => {
  useIdentityScreenCoordinates();

  it('selects a bed with a mouse click without moving it', () => {
    const onSelectBed = vi.fn();
    const onBedMove = vi.fn();

    render(
      <LocationLayoutCanvas
        beds={BEDS}
        viewBox="0 0 400 400"
        label="Layout"
        mode={LAYOUT_MODES.read}
        viewport={buildViewport()}
        onSelectBed={onSelectBed}
        onBedMove={onBedMove}
      />
    );

    const bed = screen.getByRole('button', { name: /^Bancal Tomates,/ });
    fireEvent.pointerDown(bed, {
      pointerId: 1,
      pointerType: 'mouse',
      clientX: 0,
      clientY: 0
    });
    fireEvent.pointerMove(bed, {
      pointerId: 1,
      pointerType: 'mouse',
      clientX: 3,
      clientY: 2
    });

    expect(onSelectBed).toHaveBeenCalledWith('bed-1');
    expect(onBedMove).not.toHaveBeenCalled();
  });

  it('drags a bed directly with the mouse without a long press', () => {
    const onBedDragStart = vi.fn();
    const onBedDragMove = vi.fn();
    const onBedDragEnd = vi.fn();

    render(
      <LocationLayoutCanvas
        beds={BEDS}
        viewBox="0 0 400 400"
        label="Layout"
        mode={LAYOUT_MODES.position}
        viewport={buildViewport()}
        onBedDragStart={onBedDragStart}
        onBedDragMove={onBedDragMove}
        onBedDragEnd={onBedDragEnd}
      />
    );

    const bed = screen.getByRole('button', { name: /^Bancal Tomates,/ });
    fireEvent.pointerDown(bed, {
      pointerId: 1,
      pointerType: 'mouse',
      clientX: 0,
      clientY: 0
    });
    fireEvent.pointerMove(bed, {
      pointerId: 1,
      pointerType: 'mouse',
      clientX: 10,
      clientY: -4
    });
    fireEvent.pointerUp(bed, {
      pointerId: 1,
      pointerType: 'mouse',
      clientX: 10,
      clientY: -4
    });

    expect(onBedDragStart).toHaveBeenCalledWith('bed-1', 'mouse');
    expect(onBedDragMove).toHaveBeenCalledWith(10, -4);
    expect(onBedDragEnd).toHaveBeenCalledTimes(1);
  });

  it('moves the selected bed with the keyboard', () => {
    const onBedMove = vi.fn();

    render(
      <LocationLayoutCanvas
        beds={BEDS}
        viewBox="0 0 400 400"
        label="Layout"
        mode={LAYOUT_MODES.position}
        selectedId="bed-1"
        viewport={buildViewport()}
        onBedMove={onBedMove}
      />
    );

    const bed = screen.getByRole('button', { name: /^Bancal Tomates,/ });
    fireEvent.keyDown(bed, { key: 'ArrowRight' });

    expect(onBedMove).toHaveBeenCalledWith('bed-1', 5, 0);
  });

  it('runs a marquee selection with the mouse in select tool mode', () => {
    const onMarqueePointerDown = vi.fn();
    const onMarqueePointerMove = vi.fn();
    const onMarqueePointerUp = vi.fn();

    render(
      <LocationLayoutCanvas
        beds={BEDS}
        viewBox="0 0 400 400"
        label="Layout"
        mode={LAYOUT_MODES.plants}
        selectedId="bed-1"
        toolMode={PLANTING_TOOLS.select}
        cropsByBed={new Map()}
        viewport={buildViewport()}
        onMarqueePointerDown={onMarqueePointerDown}
        onMarqueePointerMove={onMarqueePointerMove}
        onMarqueePointerUp={onMarqueePointerUp}
      />
    );

    const svg = screen.getByRole('graphics-document', { name: 'Layout' });
    fireEvent.pointerDown(svg, {
      pointerId: 1,
      pointerType: 'mouse',
      clientX: 10,
      clientY: 10
    });
    fireEvent.pointerMove(svg, {
      pointerId: 1,
      pointerType: 'mouse',
      clientX: 40,
      clientY: 40
    });
    fireEvent.pointerUp(svg, {
      pointerId: 1,
      pointerType: 'mouse',
      clientX: 40,
      clientY: 40
    });

    expect(onMarqueePointerDown).toHaveBeenCalledTimes(1);
    expect(onMarqueePointerMove).toHaveBeenCalledTimes(1);
    expect(onMarqueePointerUp).toHaveBeenCalledTimes(1);
  });

  it('pans with the mouse by forwarding surface pointer events to the viewport', () => {
    const viewport = buildViewport();

    render(
      <LocationLayoutCanvas
        beds={BEDS}
        viewBox="0 0 400 400"
        label="Layout"
        mode={LAYOUT_MODES.read}
        viewport={viewport}
      />
    );

    const svg = screen.getByRole('graphics-document', { name: 'Layout' });
    fireEvent.pointerDown(svg, {
      pointerId: 1,
      pointerType: 'mouse',
      clientX: 100,
      clientY: 100
    });
    fireEvent.pointerMove(svg, {
      pointerId: 1,
      pointerType: 'mouse',
      clientX: 140,
      clientY: 120
    });
    fireEvent.pointerUp(svg, {
      pointerId: 1,
      pointerType: 'mouse',
      clientX: 140,
      clientY: 120
    });

    expect(viewport.onPointerDown).toHaveBeenCalledTimes(1);
    expect(viewport.onPointerMove).toHaveBeenCalledTimes(1);
    expect(viewport.onPointerUp).toHaveBeenCalledTimes(1);
  });

  it('resets the zoom on a mouse double click', () => {
    const viewport = buildViewport();

    render(
      <LocationLayoutCanvas
        beds={BEDS}
        viewBox="0 0 400 400"
        label="Layout"
        mode={LAYOUT_MODES.read}
        viewport={viewport}
      />
    );

    fireEvent.doubleClick(
      screen.getByRole('graphics-document', { name: 'Layout' })
    );

    expect(viewport.resetZoom).toHaveBeenCalledTimes(1);
  });
});

describe('LocationLayoutCanvas crop press threshold', () => {
  const seedbed: ResolvedBed = { ...BEDS[0], bedType: SEEDBED_TYPE };
  const cropsByBed = new Map([
    [
      seedbed.id,
      [
        buildCropPlacementItem({
          id: 'seed-1',
          bedId: seedbed.id,
          holeId: 'hole-1',
          commonName: 'Lechuga',
          position: { x: 30, y: 25 }
        })
      ]
    ]
  ]);

  useIdentityScreenCoordinates();

  const at = (x: number, y: number) => ({
    pointerId: 1,
    pointerType: 'mouse',
    clientX: x,
    clientY: y
  });

  function renderPlanting(toolMode: PlantingToolMode) {
    const handlers = {
      onCropDragStart: vi.fn(),
      onCropDragMove: vi.fn(),
      onCropDragEnd: vi.fn(),
      onMarqueePointerDown: vi.fn(),
      onMarqueePointerMove: vi.fn()
    };
    render(
      <LocationLayoutCanvas
        beds={[seedbed]}
        viewBox="0 0 400 400"
        label="Layout"
        mode={LAYOUT_MODES.plants}
        selectedId={seedbed.id}
        toolMode={toolMode}
        cropsByBed={cropsByBed}
        viewport={buildViewport()}
        {...handlers}
      />
    );
    const mark = screen.getByRole('button', { name: /Golpe de 1/ });
    return { ...handlers, mark };
  }

  it('ends a press that barely moved without a drop point', () => {
    const { mark, onCropDragMove, onCropDragEnd } = renderPlanting(
      PLANTING_TOOLS.brush
    );

    fireEvent.pointerDown(mark, at(40, 25));
    fireEvent.pointerMove(mark, at(42, 26));
    fireEvent.pointerUp(mark, at(42, 26));

    expect(onCropDragMove).not.toHaveBeenCalled();
    expect(onCropDragEnd).toHaveBeenCalledExactlyOnceWith(null);
  });

  it('drops the mark where the pointer is once it passes the threshold', () => {
    const { mark, onCropDragMove, onCropDragEnd } = renderPlanting(
      PLANTING_TOOLS.brush
    );

    fireEvent.pointerDown(mark, at(30, 25));
    fireEvent.pointerMove(mark, at(50, 25));
    fireEvent.pointerUp(mark, at(50, 25));

    expect(onCropDragMove).toHaveBeenCalledWith({ x: 50, y: 25 });
    expect(onCropDragEnd).toHaveBeenCalledExactlyOnceWith({ x: 50, y: 25 });
  });

  it('hands the pressed mark to the select tool and waits for a real move', () => {
    const { mark, onMarqueePointerDown, onMarqueePointerMove } = renderPlanting(
      PLANTING_TOOLS.select
    );

    fireEvent.pointerDown(mark, at(30, 25));
    fireEvent.pointerMove(mark, at(32, 25));

    expect(onMarqueePointerDown).toHaveBeenCalledWith(
      { x: 30, y: 25 },
      false,
      'seed-1'
    );
    expect(onMarqueePointerMove).not.toHaveBeenCalled();

    fireEvent.pointerMove(mark, at(50, 25));

    expect(onMarqueePointerMove).toHaveBeenCalledWith({ x: 50, y: 25 }, false);
  });
});

const GREENHOUSE: ResolvedGreenhouse = {
  id: 'gh-1',
  name: 'Norte',
  width: 600,
  height: 300,
  position: { x: 0, y: 0 },
  rotation: 0
};

function greenhouseParts(container: HTMLElement) {
  const interior = container.querySelector('.layout-greenhouse__interior');
  const wall = container.querySelector('.layout-greenhouse__wall-hit');
  const svg = container.querySelector('svg');
  if (!interior || !wall || !svg) throw new Error('greenhouse not drawn');
  return { interior, wall, svg };
}

describe('LocationLayoutCanvas greenhouses', () => {
  useIdentityScreenCoordinates();

  function renderGreenhouse(
    props: Partial<Parameters<typeof LocationLayoutCanvas>[0]> = {}
  ) {
    const viewport = buildViewport();
    const greenhouseHandlers = {
      onSelect: vi.fn(),
      onRotate: vi.fn(),
      onDragStart: vi.fn(),
      onDragMove: vi.fn(),
      onDragEnd: vi.fn()
    };
    const onSurfaceTap = vi.fn();
    const onDeselect = vi.fn();
    const view = render(
      <LocationLayoutCanvas
        beds={BEDS}
        greenhouses={[GREENHOUSE]}
        viewBox="0 0 800 400"
        label="Layout"
        mode={LAYOUT_MODES.position}
        viewport={viewport}
        greenhouseHandlers={greenhouseHandlers}
        onSurfaceTap={onSurfaceTap}
        onDeselect={onDeselect}
        {...props}
      />
    );
    return {
      ...view,
      viewport,
      greenhouseHandlers,
      onSurfaceTap,
      onDeselect,
      ...greenhouseParts(view.container)
    };
  }

  const mouse = { pointerId: 1, pointerType: 'mouse' } as const;

  it('pans the view when dragging from the free interior and does not move the greenhouse', () => {
    const { interior, viewport, greenhouseHandlers } = renderGreenhouse();

    fireEvent.pointerDown(interior, { ...mouse, clientX: 300, clientY: 150 });
    fireEvent.pointerMove(interior, { ...mouse, clientX: 340, clientY: 150 });

    expect(viewport.onPointerDown).toHaveBeenCalled();
    expect(viewport.onPointerMove).toHaveBeenCalled();
    expect(greenhouseHandlers.onDragStart).not.toHaveBeenCalled();
    expect(greenhouseHandlers.onDragMove).not.toHaveBeenCalled();
  });

  it('moves the greenhouse when dragging from its wall', () => {
    const { wall, viewport, greenhouseHandlers } = renderGreenhouse();

    fireEvent.pointerDown(wall, { ...mouse, clientX: 0, clientY: 100 });
    fireEvent.pointerMove(wall, { ...mouse, clientX: 40, clientY: 100 });
    fireEvent.pointerUp(wall, { ...mouse, clientX: 40, clientY: 100 });

    expect(greenhouseHandlers.onDragStart).toHaveBeenCalledWith(
      'gh-1',
      'mouse'
    );
    expect(greenhouseHandlers.onDragMove).toHaveBeenCalledWith(40, 0);
    expect(greenhouseHandlers.onDragEnd).toHaveBeenCalledTimes(1);
    expect(viewport.onPointerDown).not.toHaveBeenCalled();
  });

  it('converts the wall drag to centimetres with the real screen scale', () => {
    const { wall, greenhouseHandlers } = renderGreenhouse({
      viewBox: '0 0 1600 800'
    });

    fireEvent.pointerDown(wall, { ...mouse, clientX: 0, clientY: 100 });
    fireEvent.pointerMove(wall, { ...mouse, clientX: 40, clientY: 100 });

    expect(greenhouseHandlers.onDragMove).toHaveBeenCalledWith(80, 0);
  });

  it('reports the plan point of a short tap on the free interior', () => {
    const { interior, svg, onSurfaceTap, onDeselect } = renderGreenhouse();

    fireEvent.pointerDown(interior, { ...mouse, clientX: 300, clientY: 150 });
    fireEvent.pointerUp(svg, { ...mouse, clientX: 301, clientY: 150 });

    expect(onDeselect).toHaveBeenCalledTimes(1);
    expect(onSurfaceTap).toHaveBeenCalledExactlyOnceWith({ x: 301, y: 150 });
  });

  it('does not report a tap that moved past the threshold', () => {
    const { interior, svg, onSurfaceTap } = renderGreenhouse();

    fireEvent.pointerDown(interior, { ...mouse, clientX: 300, clientY: 150 });
    fireEvent.pointerUp(svg, { ...mouse, clientX: 360, clientY: 150 });

    expect(onSurfaceTap).not.toHaveBeenCalled();
  });

  it('does not select a greenhouse with a short tap in planting mode', () => {
    const { interior, svg, onSurfaceTap } = renderGreenhouse({
      mode: LAYOUT_MODES.plants
    });

    fireEvent.pointerDown(interior, { ...mouse, clientX: 300, clientY: 150 });
    fireEvent.pointerUp(svg, { ...mouse, clientX: 300, clientY: 150 });

    expect(onSurfaceTap).not.toHaveBeenCalled();
  });

  it('marks a bed that conflicts with a wall as overlapping', () => {
    const { container } = renderGreenhouse({ overlappingBedIds: ['bed-1'] });

    expect(container.querySelector('[data-bed-id="bed-1"]')).toHaveClass(
      'location-layout-canvas__bed--overlapping'
    );
    expect(container.querySelector('[data-bed-id="bed-2"]')).not.toHaveClass(
      'location-layout-canvas__bed--overlapping'
    );
  });
});
