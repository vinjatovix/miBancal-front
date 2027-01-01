import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import LocationLayoutCanvas, {
  type LocationLayoutCanvasProps
} from '../../../../src/components/beds/layout/LocationLayoutCanvas';
import {
  LAYOUT_MODES,
  type ResolvedBed
} from '../../../../src/components/beds/layout/utils/layoutTypes';
import { useBedViewport } from '../../../../src/components/beds/visualizer/hooks/useBedViewport';
import '../../../../src/i18n/messages/seeds';
import { PLANTING_TOOLS } from '../../../../src/types/PlantInstance/brushSelectionTypes';
import type { CropPlacementItem } from '../../../../src/types/PlantInstance/plantPlacementTypes';
import {
  restoreCanvasGeometry,
  stubIdentityCanvasGeometry
} from '../../../test-utils/identityCanvasGeometry';
import {
  restorePointerCapture,
  stubPointerCapture
} from '../../../test-utils/pointerCapture';

const BED: ResolvedBed = {
  id: 'bed-1',
  name: 'Tomates',
  width: 100,
  height: 50,
  shape: { kind: 'rectangle' },
  position: { x: 0, y: 0 },
  rotation: 0
};

const TOMATO: CropPlacementItem = {
  id: 'tomato',
  bedId: BED.id,
  plantId: 'plant-1',
  commonName: 'Tomate',
  scientificName: 'Solanum lycopersicum',
  position: { x: 20, y: 20 },
  vitalRadius: 10,
  growthStatus: 'growing',
  version: 1
};

const INITIAL_VIEW = { zoom: 1, panX: 0, panY: 0 };
const SIDE_AND_DOWN = { deltaX: 12, deltaY: 30 };
const MOVED_VIEW = { zoom: 1, panX: -12, panY: -30 };
const ZOOM_IN_AT_THE_RIGHT = {
  ctrlKey: true,
  deltaY: -100,
  clientX: 600,
  clientY: 300
};
const MOUSE = { pointerId: 1, pointerType: 'mouse', button: 0 };
const GESTURES = { start: 'gesturestart', change: 'gesturechange' } as const;
type GestureName = (typeof GESTURES)[keyof typeof GESTURES];

const changeHandlers = {
  onSelectBed: vi.fn(),
  onDeselect: vi.fn(),
  onSurfaceTap: vi.fn(),
  onBedMove: vi.fn(),
  onBedRotate: vi.fn(),
  onBedDragStart: vi.fn(),
  onBedDragMove: vi.fn(),
  onBedDragEnd: vi.fn(),
  onCropSelect: vi.fn(),
  onCropClick: vi.fn(),
  onInspectCrop: vi.fn(),
  onBrushPointerDown: vi.fn(),
  onBrushPointerMove: vi.fn(),
  onBrushPointerUp: vi.fn(),
  onMarqueePointerDown: vi.fn(),
  onMarqueePointerMove: vi.fn(),
  onMarqueePointerUp: vi.fn()
} satisfies Partial<LocationLayoutCanvasProps>;

function Canvas(props: Partial<LocationLayoutCanvasProps>) {
  const viewport = useBedViewport();
  const { zoom, panX, panY } = viewport;
  return (
    <>
      <output data-testid="view">{JSON.stringify({ zoom, panX, panY })}</output>
      <LocationLayoutCanvas
        beds={[BED]}
        cropsByBed={new Map([[BED.id, [TOMATO]]])}
        showPlants
        viewBox="0 0 800 600"
        label="Plano a escala"
        mode={LAYOUT_MODES.read}
        toolMode={PLANTING_TOOLS.brush}
        viewport={viewport}
        {...changeHandlers}
        {...props}
      />
    </>
  );
}

const surface = () => screen.getByRole('graphics-document');
const crop = () => screen.getByRole('button', { name: /^Tomate/ });
const actionsButton = () =>
  screen.getByRole('button', { name: 'Acciones del bancal Tomates' });

function view(): typeof INITIAL_VIEW {
  return JSON.parse(screen.getByTestId('view').textContent ?? '{}');
}

function isCancelled(target: Element, init: object): boolean {
  return !fireEvent.wheel(target, init);
}

function isPinchCancelled(
  name: GestureName,
  scale: number,
  target: Element = surface()
): boolean {
  const event = new Event(name, { bubbles: true, cancelable: true });
  Object.assign(event, { scale, clientX: 400, clientY: 300 });
  return !fireEvent(target, event);
}

beforeEach(() => {
  vi.clearAllMocks();
  stubPointerCapture();
  stubIdentityCanvasGeometry();
  vi.spyOn(SVGElement.prototype, 'getBoundingClientRect').mockReturnValue(
    new DOMRect(0, 0, 800, 600)
  );
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  restorePointerCapture();
  restoreCanvasGeometry();
  Reflect.deleteProperty(navigator, 'maxTouchPoints');
});

describe('LocationLayoutCanvas with a wheel or a touchpad', () => {
  it.each(
    Object.values(LAYOUT_MODES).flatMap((mode) => [
      { mode, isViewOnly: false },
      { mode, isViewOnly: true }
    ])
  )(
    'pans and changes nothing in $mode mode with view only $isViewOnly',
    (props) => {
      render(<Canvas {...props} />);

      expect(isCancelled(surface(), SIDE_AND_DOWN)).toBe(true);

      expect(view()).toEqual(MOVED_VIEW);
      for (const handler of Object.values(changeHandlers))
        expect(handler).not.toHaveBeenCalled();
    }
  );

  it('pans the height of the plan when the wheel scrolls by pages', () => {
    vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(600);
    render(<Canvas />);

    fireEvent.wheel(surface(), {
      deltaY: 1,
      deltaMode: WheelEvent.DOM_DELTA_PAGE
    });

    expect(view()).toEqual({ zoom: 1, panX: 0, panY: -600 });
  });

  it('zooms towards the pointer with Ctrl', () => {
    render(<Canvas />);

    expect(isCancelled(surface(), ZOOM_IN_AT_THE_RIGHT)).toBe(true);

    expect(view()).toEqual({ zoom: 1.25, panX: -50, panY: 0 });
  });

  it('keeps the page from zooming when the plan is at its maximum', () => {
    render(<Canvas />);
    for (let i = 0; i < 30; i++)
      fireEvent.wheel(surface(), ZOOM_IN_AT_THE_RIGHT);
    const atMaximum = view();

    expect(isCancelled(surface(), ZOOM_IN_AT_THE_RIGHT)).toBe(true);

    expect(atMaximum.zoom).toBeGreaterThan(1);
    expect(view()).toEqual(atMaximum);
  });

  it('ignores the wheel while a mouse button is pressed', () => {
    render(<Canvas />);

    expect(isCancelled(surface(), { ...SIDE_AND_DOWN, buttons: 1 })).toBe(true);

    expect(view()).toEqual(INITIAL_VIEW);
  });

  it('ignores the wheel during a gesture on the plan', () => {
    render(<Canvas isGestureActive />);

    expect(isCancelled(surface(), SIDE_AND_DOWN)).toBe(true);

    expect(view()).toEqual(INITIAL_VIEW);
  });

  it('ignores the wheel while the floor is held and pans after the release', () => {
    render(<Canvas />);
    fireEvent.pointerDown(surface(), { ...MOUSE, clientX: 500, clientY: 500 });

    expect(isCancelled(surface(), SIDE_AND_DOWN)).toBe(true);
    expect(view()).toEqual(INITIAL_VIEW);

    fireEvent.pointerUp(surface(), { ...MOUSE, clientX: 500, clientY: 500 });
    fireEvent.wheel(surface(), SIDE_AND_DOWN);
    expect(view()).toEqual(MOVED_VIEW);
  });

  it('pans over the actions button but leaves the open menu its own scroll', () => {
    render(<Canvas mode={LAYOUT_MODES.position} selectedId={BED.id} />);

    expect(isCancelled(actionsButton(), SIDE_AND_DOWN)).toBe(true);
    expect(view()).toEqual(MOVED_VIEW);

    fireEvent.click(actionsButton());
    expect(isCancelled(screen.getByRole('menu'), SIDE_AND_DOWN)).toBe(false);
    expect(isCancelled(screen.getAllByRole('menuitem')[0], SIDE_AND_DOWN)).toBe(
      false
    );
    expect(view()).toEqual(MOVED_VIEW);

    fireEvent.wheel(surface(), SIDE_AND_DOWN);
    expect(view()).toEqual({ zoom: 1, panX: -24, panY: -60 });
    expect(screen.getByRole('menu')).toBeInTheDocument();
  });

  it('reports the brush position again without moving the pointer', () => {
    const onPointerHover = vi.fn();
    render(
      <Canvas mode={LAYOUT_MODES.plants} onPointerHover={onPointerHover} />
    );
    fireEvent.pointerMove(surface(), { ...MOUSE, clientX: 30, clientY: 40 });
    onPointerHover.mockClear();

    fireEvent.wheel(surface(), { deltaY: 30 });

    expect(onPointerHover).toHaveBeenCalledExactlyOnceWith({
      global: { x: 30, y: 40 }
    });
  });

  it('hides the text of a pointed crop and cancels the one on its way', () => {
    vi.useFakeTimers();
    render(<Canvas />);
    fireEvent.pointerEnter(crop(), MOUSE);
    act(() => vi.advanceTimersByTime(1000));
    expect(screen.getByRole('tooltip')).toBeInTheDocument();

    fireEvent.wheel(surface(), SIDE_AND_DOWN);
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();

    fireEvent.pointerLeave(crop(), MOUSE);
    fireEvent.pointerEnter(crop(), MOUSE);
    act(() => vi.advanceTimersByTime(500));
    fireEvent.wheel(surface(), SIDE_AND_DOWN);
    act(() => vi.advanceTimersByTime(1000));
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('follows the scale of a Safari pinch', () => {
    render(<Canvas />);

    expect(isPinchCancelled(GESTURES.start, 1)).toBe(true);
    expect(isPinchCancelled(GESTURES.change, 1.1)).toBe(true);
    expect(view().zoom).toBeCloseTo(1.1, 4);

    expect(isPinchCancelled(GESTURES.change, 1.21)).toBe(true);
    expect(view()).toEqual({ zoom: 1.21, panX: 0, panY: 0 });
  });

  it('adds a second Safari pinch to the zoom of the first one', () => {
    render(<Canvas />);
    isPinchCancelled(GESTURES.start, 1);
    isPinchCancelled(GESTURES.change, 1.21);

    isPinchCancelled(GESTURES.start, 1);
    isPinchCancelled(GESTURES.change, 1.1);

    expect(view().zoom).toBeCloseTo(1.331, 4);
  });

  it('skips a Safari pinch step without a positive scale', () => {
    render(<Canvas />);
    isPinchCancelled(GESTURES.start, 1);
    isPinchCancelled(GESTURES.change, 0.5);

    expect(isPinchCancelled(GESTURES.change, 0)).toBe(true);
    expect(view().zoom).toBe(0.5);

    isPinchCancelled(GESTURES.change, 0.6);
    expect(view().zoom).toBeCloseTo(0.6, 4);
  });

  it('does not zoom with a Safari pinch over the open menu', () => {
    render(<Canvas mode={LAYOUT_MODES.position} selectedId={BED.id} />);
    fireEvent.click(actionsButton());
    const menu = screen.getByRole('menu');

    expect(isPinchCancelled(GESTURES.start, 1, menu)).toBe(false);
    expect(isPinchCancelled(GESTURES.change, 1.1, menu)).toBe(false);

    expect(view()).toEqual(INITIAL_VIEW);
  });

  it('does not jump when a Safari pinch outlasts a gesture on the plan', () => {
    const { rerender } = render(<Canvas isGestureActive />);

    expect(isPinchCancelled(GESTURES.start, 1)).toBe(true);
    expect(isPinchCancelled(GESTURES.change, 1.1)).toBe(true);
    expect(view()).toEqual(INITIAL_VIEW);

    rerender(<Canvas />);
    isPinchCancelled(GESTURES.change, 1.21);
    expect(view().zoom).toBeCloseTo(1.1, 4);
  });

  it('leaves the pinch of a touch screen to its own handling', () => {
    Object.defineProperty(navigator, 'maxTouchPoints', {
      configurable: true,
      value: 5
    });
    render(<Canvas />);

    expect(isPinchCancelled(GESTURES.start, 1)).toBe(false);
    expect(isPinchCancelled(GESTURES.change, 1.1)).toBe(false);

    expect(view()).toEqual(INITIAL_VIEW);
  });

  it('stops listening when it is removed', () => {
    const { unmount } = render(<Canvas />);
    const removed = surface();
    expect(isCancelled(removed, SIDE_AND_DOWN)).toBe(true);

    unmount();

    expect(isCancelled(removed, SIDE_AND_DOWN)).toBe(false);
  });
});
