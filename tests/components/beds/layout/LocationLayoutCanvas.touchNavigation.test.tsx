import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import LocationLayoutCanvas from '../../../../src/components/beds/layout/LocationLayoutCanvas';
import type {
  LayoutMode,
  ResolvedBed
} from '../../../../src/components/beds/layout/utils/layoutTypes';
import { useBedViewport } from '../../../../src/components/beds/visualizer/hooks/useBedViewport';
import type { PlantingToolMode } from '../../../../src/types/PlantInstance/brushSelectionTypes';
import '../../../../src/i18n/messages/seeds';
import {
  restorePointerCapture,
  stubPointerCapture
} from '../../../test-utils/pointerCapture';

const BEDS: readonly ResolvedBed[] = [
  {
    id: 'bed-1',
    name: 'Tomates',
    width: 100,
    height: 50,
    shape: { kind: 'rectangle' },
    position: { x: 0, y: 0 },
    rotation: 0
  }
];

interface PlantingGestureHandlers {
  readonly onBrushPointerMove: () => void;
  readonly onBrushPointerUp: () => void;
  readonly onBrushPointerCancel: () => void;
  readonly onMarqueePointerUp: () => void;
}

interface SecondFingerHandlers {
  readonly onGestureCancel: () => void;
  readonly onBrushPointerUp: () => void;
  readonly onBrushPointerCancel: () => void;
  readonly onMarqueePointerUp: () => void;
  readonly onBedDragMove: () => void;
  readonly onBedDragEnd: () => void;
}

function CanvasWithViewport({
  mode,
  toolMode = 'brush',
  handlers
}: {
  readonly mode: LayoutMode;
  readonly toolMode?: PlantingToolMode;
  readonly handlers?: PlantingGestureHandlers | SecondFingerHandlers;
}) {
  const viewport = useBedViewport();
  return (
    <>
      <output data-testid="view">
        {JSON.stringify({ zoom: viewport.zoom, panX: viewport.panX })}
      </output>
      <LocationLayoutCanvas
        beds={BEDS}
        viewBox="0 0 1000 1000"
        label="Plano a escala"
        mode={mode}
        toolMode={toolMode}
        selectedId="bed-1"
        viewport={viewport}
        {...handlers}
      />
    </>
  );
}

function touch(id: number, clientX: number, clientY: number) {
  return { pointerId: id, pointerType: 'touch', clientX, clientY, button: 0 };
}

function surface(): Element {
  return screen.getByRole('graphics-document');
}

function dragOneFinger(id: number): void {
  fireEvent.pointerDown(surface(), touch(id, 500, 500));
  fireEvent.pointerMove(surface(), touch(id, 520, 500));
  fireEvent.pointerMove(surface(), touch(id, 560, 500));
  fireEvent.pointerUp(surface(), touch(id, 560, 500));
}

function pinchOpen(): void {
  fireEvent.pointerDown(surface(), touch(1, 400, 500));
  fireEvent.pointerDown(surface(), touch(2, 600, 500));
  fireEvent.pointerMove(surface(), touch(2, 700, 500));
  fireEvent.pointerUp(surface(), touch(1, 400, 500));
  fireEvent.pointerUp(surface(), touch(2, 700, 500));
}

function currentView(): { zoom: number; panX: number } {
  return JSON.parse(screen.getByTestId('view').textContent ?? '{}');
}

class IdentityDOMPoint {
  readonly x: number;
  readonly y: number;

  constructor(x: number, y: number) {
    this.x = x;
    this.y = y;
  }

  matrixTransform(): { x: number; y: number } {
    return { x: this.x, y: this.y };
  }
}

function plantingGestureHandlers(): PlantingGestureHandlers {
  return {
    onBrushPointerMove: vi.fn(),
    onBrushPointerUp: vi.fn(),
    onBrushPointerCancel: vi.fn(),
    onMarqueePointerUp: vi.fn()
  };
}

describe('LocationLayoutCanvas touch navigation', () => {
  beforeEach(() => {
    stubPointerCapture();
  });

  afterEach(() => {
    restorePointerCapture();
  });

  it.each<LayoutMode>(['read', 'position', 'plants'])(
    'pans with one finger after the browser cancels a touch in %s mode',
    (mode) => {
      render(<CanvasWithViewport mode={mode} />);

      fireEvent.pointerDown(surface(), touch(1, 200, 300));
      fireEvent.pointerCancel(surface(), touch(1, 200, 300));
      dragOneFinger(2);

      expect(currentView()).toEqual({ zoom: 1, panX: 60 });
    }
  );

  it.each<LayoutMode>(['read', 'position', 'plants'])(
    'keeps panning with one finger after a pinch in %s mode',
    (mode) => {
      render(<CanvasWithViewport mode={mode} />);

      pinchOpen();
      const afterPinch = currentView();
      dragOneFinger(3);

      expect(currentView()).toEqual({
        zoom: afterPinch.zoom,
        panX: afterPinch.panX + 60
      });
    }
  );
});

describe('LocationLayoutCanvas pinch over a bed', () => {
  beforeEach(() => {
    stubPointerCapture();
    vi.stubGlobal('DOMPoint', IdentityDOMPoint);
    Object.defineProperty(SVGElement.prototype, 'getScreenCTM', {
      configurable: true,
      value: () => ({ inverse: () => ({}) })
    });
  });

  afterEach(() => {
    restorePointerCapture();
    vi.unstubAllGlobals();
    Reflect.deleteProperty(SVGElement.prototype, 'getScreenCTM');
  });

  function secondFingerHandlers(): SecondFingerHandlers {
    return {
      onGestureCancel: vi.fn(),
      onBrushPointerUp: vi.fn(),
      onBrushPointerCancel: vi.fn(),
      onMarqueePointerUp: vi.fn(),
      onBedDragMove: vi.fn(),
      onBedDragEnd: vi.fn()
    };
  }

  function bed(): Element {
    return screen.getByRole('button', { name: /Tomates/, pressed: true });
  }

  const PLACES: readonly {
    readonly mode: LayoutMode;
    readonly toolMode: PlantingToolMode;
  }[] = [
    { mode: 'read', toolMode: 'brush' },
    { mode: 'position', toolMode: 'brush' },
    { mode: 'plants', toolMode: 'brush' },
    { mode: 'plants', toolMode: 'select' }
  ];

  it.each(PLACES)(
    'zooms with both fingers on the bed in $mode mode with $toolMode',
    ({ mode, toolMode }) => {
      const handlers = secondFingerHandlers();
      render(
        <CanvasWithViewport
          mode={mode}
          toolMode={toolMode}
          handlers={handlers}
        />
      );

      fireEvent.pointerDown(bed(), touch(1, 10, 20));
      fireEvent.pointerDown(bed(), touch(2, 50, 20));
      fireEvent.pointerMove(bed(), touch(2, 90, 20));
      fireEvent.pointerUp(bed(), touch(1, 10, 20));
      fireEvent.pointerUp(bed(), touch(2, 90, 20));

      expect(currentView().zoom).toBe(2);
      expect(handlers.onGestureCancel).toHaveBeenCalledTimes(1);
      expect(handlers.onBrushPointerUp).not.toHaveBeenCalled();
      expect(handlers.onMarqueePointerUp).not.toHaveBeenCalled();
      expect(handlers.onBedDragMove).not.toHaveBeenCalled();
      expect(handlers.onBedDragEnd).not.toHaveBeenCalled();
    }
  );

  it('zooms when only the second finger is on the bed', () => {
    render(<CanvasWithViewport mode="read" />);

    fireEvent.pointerDown(surface(), touch(1, 200, 20));
    fireEvent.pointerDown(bed(), touch(2, 100, 20));
    fireEvent.pointerMove(bed(), touch(2, 50, 20));

    expect(currentView().zoom).toBe(1.5);
  });

  it('cancels the stroke of the first finger', () => {
    const handlers = secondFingerHandlers();
    render(
      <CanvasWithViewport mode="plants" toolMode="brush" handlers={handlers} />
    );

    fireEvent.pointerDown(bed(), touch(1, 10, 20));
    fireEvent.pointerDown(bed(), touch(2, 50, 20));

    expect(handlers.onBrushPointerCancel).toHaveBeenCalledTimes(1);
  });

  it('draws again with one finger after the pinch', () => {
    const handlers = secondFingerHandlers();
    render(
      <CanvasWithViewport mode="plants" toolMode="brush" handlers={handlers} />
    );

    fireEvent.pointerDown(bed(), touch(1, 10, 20));
    fireEvent.pointerDown(bed(), touch(2, 50, 20));
    fireEvent.pointerUp(bed(), touch(2, 50, 20));
    fireEvent.pointerUp(bed(), touch(1, 10, 20));
    fireEvent.pointerDown(bed(), touch(3, 10, 20));
    fireEvent.pointerUp(bed(), touch(3, 10, 20));

    expect(handlers.onBrushPointerUp).toHaveBeenCalledTimes(1);
    expect(handlers.onGestureCancel).toHaveBeenCalledTimes(1);
  });
});

describe('LocationLayoutCanvas cancelled planting touch', () => {
  beforeEach(() => {
    stubPointerCapture();
    vi.stubGlobal('DOMPoint', IdentityDOMPoint);
    Object.defineProperty(SVGElement.prototype, 'getScreenCTM', {
      configurable: true,
      value: () => ({ inverse: () => ({}) })
    });
  });

  afterEach(() => {
    restorePointerCapture();
    vi.unstubAllGlobals();
    Reflect.deleteProperty(SVGElement.prototype, 'getScreenCTM');
  });

  it('routes a cancelled brush touch to the stroke cancel handler, not to the stroke end', () => {
    const handlers = plantingGestureHandlers();
    render(
      <CanvasWithViewport mode="plants" toolMode="brush" handlers={handlers} />
    );

    fireEvent.pointerDown(surface(), touch(1, 10, 10));
    fireEvent.pointerCancel(surface(), touch(1, 10, 10));

    expect(handlers.onBrushPointerCancel).toHaveBeenCalledTimes(1);
    expect(handlers.onBrushPointerUp).not.toHaveBeenCalled();
  });

  it('routes a cancelled selection touch to the selection end handler', () => {
    const handlers = plantingGestureHandlers();
    render(
      <CanvasWithViewport mode="plants" toolMode="select" handlers={handlers} />
    );

    fireEvent.pointerDown(surface(), touch(1, 10, 10));
    fireEvent.pointerCancel(surface(), touch(1, 10, 10));

    expect(handlers.onMarqueePointerUp).toHaveBeenCalledTimes(1);
  });

  it.each<PlantingToolMode>(['brush', 'select'])(
    'does not end a %s gesture when the cancelled touch was panning outside the bed',
    (toolMode) => {
      const handlers = plantingGestureHandlers();
      render(
        <CanvasWithViewport
          mode="plants"
          toolMode={toolMode}
          handlers={handlers}
        />
      );

      fireEvent.pointerDown(surface(), touch(1, 900, 900));
      fireEvent.pointerCancel(surface(), touch(1, 900, 900));

      expect(handlers.onBrushPointerCancel).not.toHaveBeenCalled();
      expect(handlers.onMarqueePointerUp).not.toHaveBeenCalled();
    }
  );

  it('previews the brush again after a cancelled pan outside the bed', () => {
    const handlers = plantingGestureHandlers();
    render(
      <CanvasWithViewport mode="plants" toolMode="brush" handlers={handlers} />
    );

    fireEvent.pointerDown(surface(), touch(1, 900, 900));
    fireEvent.pointerCancel(surface(), touch(1, 900, 900));
    fireEvent.pointerMove(surface(), touch(2, 10, 10));

    expect(handlers.onBrushPointerMove).toHaveBeenCalledWith({ x: 10, y: 10 });
  });
});
