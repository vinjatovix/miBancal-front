import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import LocationLayoutCanvas from '../../../../src/components/beds/layout/LocationLayoutCanvas';
import type { BedViewportState } from '../../../../src/components/beds/visualizer/hooks/useBedViewport';
import type { ResolvedBed } from '../../../../src/components/beds/layout/utils/layoutTypes';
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
        mode="read"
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
        mode="position"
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
        mode="position"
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
        mode="plants"
        selectedId="bed-1"
        toolMode="select"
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
        mode="read"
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
        mode="read"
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
  const seedbed: ResolvedBed = { ...BEDS[0], bedType: 'seedbed' };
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

  function renderPlanting(toolMode: 'plant-single' | 'select') {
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
        mode="plants"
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
    const { mark, onCropDragMove, onCropDragEnd } =
      renderPlanting('plant-single');

    fireEvent.pointerDown(mark, at(40, 25));
    fireEvent.pointerMove(mark, at(42, 26));
    fireEvent.pointerUp(mark, at(42, 26));

    expect(onCropDragMove).not.toHaveBeenCalled();
    expect(onCropDragEnd).toHaveBeenCalledExactlyOnceWith(null);
  });

  it('drops the mark where the pointer is once it passes the threshold', () => {
    const { mark, onCropDragMove, onCropDragEnd } =
      renderPlanting('plant-single');

    fireEvent.pointerDown(mark, at(30, 25));
    fireEvent.pointerMove(mark, at(50, 25));
    fireEvent.pointerUp(mark, at(50, 25));

    expect(onCropDragMove).toHaveBeenCalledWith({ x: 50, y: 25 });
    expect(onCropDragEnd).toHaveBeenCalledExactlyOnceWith({ x: 50, y: 25 });
  });

  it('hands the pressed mark to the select tool and waits for a real move', () => {
    const { mark, onMarqueePointerDown, onMarqueePointerMove } =
      renderPlanting('select');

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
