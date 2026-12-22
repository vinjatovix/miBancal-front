import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  useCanvasPointerHover,
  type HoverPointerEvent,
  type HoverViewport,
  type RenderedCrops
} from '../../../../../src/components/beds/layout/hooks/useCanvasPointerHover';
import type { Point } from '../../../../../src/components/beds/layout/utils/layoutGeometry';
import type { PointerHover } from '../../../../../src/types/PlantInstance/brushSelectionTypes';
import { buildCropPlacementItem } from '../../../../fixtures/plantInstances/buildPlantInstance';

const VIEWPORT: HoverViewport = { zoom: 1, panX: 0, panY: 0 };

interface HookProps {
  readonly viewport: HoverViewport;
  readonly clientToGlobal: (clientX: number, clientY: number) => Point | null;
  readonly onHover: ((hover: PointerHover | null) => void) | undefined;
  readonly renderedCrops: RenderedCrops;
}

function scaledByZoom(zoom: number) {
  return (clientX: number, clientY: number): Point => ({
    x: clientX / zoom,
    y: clientY / zoom
  });
}

function setup(overrides: Partial<HookProps> = {}) {
  const onHover = vi.fn<(hover: PointerHover | null) => void>();
  const initialProps: HookProps = {
    viewport: VIEWPORT,
    clientToGlobal: scaledByZoom(1),
    onHover,
    renderedCrops: new Map(),
    ...overrides
  };
  const utils = renderHook(
    (props: HookProps) =>
      useCanvasPointerHover(
        props.viewport,
        props.clientToGlobal,
        props.onHover,
        props.renderedCrops
      ),
    { initialProps }
  );
  return { ...utils, onHover, initialProps };
}

function pointer(
  overrides: Partial<HoverPointerEvent> = {}
): HoverPointerEvent {
  return {
    clientX: 40,
    clientY: 60,
    pointerType: 'mouse',
    buttons: 0,
    target: document.body,
    ...overrides
  };
}

function cropNodeChild(): Element {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const node = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  node.setAttribute('class', 'location-placement-layer__node');
  const circle = document.createElementNS(
    'http://www.w3.org/2000/svg',
    'circle'
  );
  node.append(circle);
  svg.append(node);
  document.body.append(svg);
  return circle;
}

function stubElementFromPoint(value: (() => Element | null) | undefined) {
  Object.defineProperty(document, 'elementFromPoint', {
    configurable: true,
    value
  });
}

const FREE_HOVER: PointerHover = {
  global: { x: 40, y: 60 },
  isOverCrop: false
};

describe('useCanvasPointerHover', () => {
  afterEach(() => {
    document.body.replaceChildren();
    stubElementFromPoint(undefined);
  });

  it.each(['mouse', 'pen'] as const)(
    'emits the hover of a %s pointer without buttons',
    (pointerType) => {
      const { result, onHover } = setup();

      act(() => result.current.track(pointer({ pointerType })));

      expect(onHover).toHaveBeenLastCalledWith(FREE_HOVER);
    }
  );

  it('flags a pointer over a crop node', () => {
    const { result, onHover } = setup();

    act(() => result.current.track(pointer({ target: cropNodeChild() })));

    expect(onHover).toHaveBeenLastCalledWith({
      ...FREE_HOVER,
      isOverCrop: true
    });
  });

  it.each([
    ['a touch pointer', { pointerType: 'touch' }],
    ['a pressed button', { buttons: 1 }]
  ] as const)('clears the hover for %s', (_label, overrides) => {
    const { result, onHover } = setup();

    act(() => result.current.track(pointer(overrides)));

    expect(onHover).toHaveBeenLastCalledWith(null);
  });

  it('emits the hover when a mouse button is released', () => {
    const { result, onHover } = setup();

    act(() => result.current.release(pointer()));

    expect(onHover).toHaveBeenLastCalledWith(FREE_HOVER);
  });

  it('ignores the release of a touch pointer', () => {
    const { result, onHover } = setup();

    act(() => result.current.release(pointer({ pointerType: 'touch' })));

    expect(onHover).not.toHaveBeenCalled();
  });

  it('clears the hover when the pointer leaves', () => {
    const { result, onHover } = setup();

    act(() => result.current.leave());

    expect(onHover).toHaveBeenLastCalledWith(null);
  });

  it('does not emit when the point cannot be projected', () => {
    const { result, onHover } = setup({ clientToGlobal: () => null });

    act(() => result.current.track(pointer()));

    expect(onHover).not.toHaveBeenCalled();
  });

  it('does nothing without a hover handler', () => {
    const { result } = setup({ onHover: undefined });

    expect(() => {
      act(() => result.current.track(pointer()));
      act(() => result.current.leave());
    }).not.toThrow();
  });

  it('projects the last client point again after a zoom', () => {
    const { result, onHover, rerender, initialProps } = setup();
    act(() => result.current.track(pointer()));

    rerender({
      ...initialProps,
      viewport: { ...VIEWPORT, zoom: 2 },
      clientToGlobal: scaledByZoom(2)
    });

    expect(onHover).toHaveBeenCalledTimes(2);
    expect(onHover).toHaveBeenLastCalledWith({
      global: { x: 20, y: 30 },
      isOverCrop: false
    });
  });

  it('reads the crop under the last client point after a zoom', () => {
    const crop = cropNodeChild();
    stubElementFromPoint(() => crop);
    const { result, onHover, rerender, initialProps } = setup();
    act(() => result.current.track(pointer()));

    rerender({ ...initialProps, viewport: { ...VIEWPORT, zoom: 2 } });

    expect(onHover).toHaveBeenCalledTimes(2);
    expect(onHover).toHaveBeenLastCalledWith({
      ...FREE_HOVER,
      isOverCrop: true
    });
  });

  it('reads the crop under the last client point after the crops change', () => {
    const crop = cropNodeChild();
    stubElementFromPoint(() => crop);
    const { result, onHover, rerender, initialProps } = setup();
    act(() => result.current.release(pointer()));

    rerender({
      ...initialProps,
      renderedCrops: new Map([['bed-1', [buildCropPlacementItem()]]])
    });

    expect(onHover).toHaveBeenCalledTimes(2);
    expect(onHover).toHaveBeenLastCalledWith({
      ...FREE_HOVER,
      isOverCrop: true
    });
  });

  it('treats a missing element lookup as no crop after a zoom', () => {
    const { result, onHover, rerender, initialProps } = setup();
    act(() => result.current.track(pointer({ target: cropNodeChild() })));

    rerender({ ...initialProps, viewport: { ...VIEWPORT, zoom: 2 } });

    expect(onHover).toHaveBeenCalledTimes(2);
    expect(onHover).toHaveBeenLastCalledWith(FREE_HOVER);
  });

  it('does not emit after a pan once the pointer left', () => {
    const { result, onHover, rerender, initialProps } = setup();
    act(() => result.current.track(pointer()));
    act(() => result.current.leave());

    rerender({ ...initialProps, viewport: { ...VIEWPORT, panX: 30 } });

    expect(onHover).toHaveBeenCalledTimes(2);
    expect(onHover).toHaveBeenLastCalledWith(null);
  });
});
