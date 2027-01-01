import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  TOOLTIP_ANCHORS,
  useCropTooltip,
  type CropPointerEvent
} from '../../../../../src/components/beds/layout/hooks/useCropTooltip';
import { LAYOUT_MODES } from '../../../../../src/components/beds/layout/utils/layoutTypes';
import { buildCropPlacementItem } from '../../../../fixtures/plantInstances/buildPlantInstance';

const CROP_ID = 'crop-1';
const LABEL = 'Tomate';
const CANVAS = { left: 100, top: 50, width: 300, height: 400 };
const CROPS = new Map([['bed-1', [buildCropPlacementItem({ id: CROP_ID })]]]);

const INITIAL = {
  isActive: true,
  mode: LAYOUT_MODES.plants,
  cropsByBed: CROPS
} as const;

type Props = Omit<Parameters<typeof useCropTooltip>[0], 'containerRef'>;

function pointerAt(
  x: number,
  y: number,
  overrides: Partial<CropPointerEvent> = {}
): CropPointerEvent {
  return {
    clientX: CANVAS.left + x,
    clientY: CANVAS.top + y,
    pointerType: 'mouse',
    buttons: 0,
    ...overrides
  };
}

const MIDDLE = pointerAt(150, 200);

function setup(props: Partial<Props> = {}) {
  const container = document.createElement('div');
  container.getBoundingClientRect = () => CANVAS as DOMRect;
  const containerRef = { current: container };
  const initialProps: Props = { ...INITIAL, ...props };
  const { result, rerender } = renderHook(
    (current: Props) => useCropTooltip({ ...current, containerRef }),
    { initialProps }
  );
  return {
    tooltip: () => result.current.tooltip,
    hoveredCropId: () => result.current.hoveredCropId,
    enter: (event = MIDDLE) =>
      act(() =>
        result.current.hoverHandlers.onCropHoverEnter(CROP_ID, LABEL, event)
      ),
    move: (event: CropPointerEvent) =>
      act(() => result.current.hoverHandlers.onCropHoverMove(event)),
    leave: () => act(() => result.current.hoverHandlers.onCropHoverLeave()),
    press: (event = MIDDLE) => act(() => result.current.hideOnPress(event)),
    change: (next: Partial<Props>) => rerender({ ...initialProps, ...next })
  };
}

function wait(ms: number): void {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

describe('useCropTooltip', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('shows the text after one second on the crop', () => {
    const { enter, tooltip } = setup();
    enter();

    wait(999);
    expect(tooltip()).toBeNull();

    wait(1);
    expect(tooltip()).toMatchObject({ label: LABEL, x: 150, y: 200 });
  });

  it.each(['leave', 'press'] as const)('does not show it after a %s', (way) => {
    const page = setup();
    page.enter();
    wait(500);

    page[way]();
    wait(1000);

    expect(page.tooltip()).toBeNull();
  });

  it.each(['leave', 'press'] as const)('hides it with a %s', (way) => {
    const page = setup();
    page.enter();
    wait(1000);

    page[way]();

    expect(page.tooltip()).toBeNull();
  });

  it('keeps the crop hovered when it is pressed', () => {
    const { enter, press, hoveredCropId } = setup();
    enter();

    press();

    expect(hoveredCropId()).toBe(CROP_ID);
  });

  it('keeps showing it with a long touch', () => {
    const touch = pointerAt(150, 200, { pointerType: 'touch', buttons: 1 });
    const { enter, press, tooltip } = setup();
    enter(touch);
    press(touch);

    wait(1000);

    expect(tooltip()).toMatchObject({ label: LABEL });
  });

  it('ignores a crop reached with the button of the mouse down', () => {
    const { enter, tooltip } = setup();

    enter(pointerAt(150, 200, { buttons: 1 }));
    wait(1000);

    expect(tooltip()).toBeNull();
  });

  it.each([
    ['the crop is gone', { cropsByBed: new Map() }],
    ['it is turned off', { isActive: false }],
    ['the mode changes', { mode: LAYOUT_MODES.read }]
  ])('hides it for good when %s', (_reason, change) => {
    const page = setup();
    page.enter();
    wait(1000);
    expect(page.tooltip()).not.toBeNull();

    page.change(change);
    expect(page.tooltip()).toBeNull();

    page.change({});
    wait(1000);
    expect(page.tooltip()).toBeNull();
  });

  it.each([
    ['the crop is gone', { cropsByBed: new Map() }],
    ['it is turned off', { isActive: false }],
    ['the mode changes', { mode: LAYOUT_MODES.read }]
  ])('forgets the wait when %s', (_reason, change) => {
    const page = setup();
    page.enter();
    wait(500);

    page.change(change);
    page.change({});
    wait(1000);

    expect(page.tooltip()).toBeNull();
  });

  it.each([
    [20, TOOLTIP_ANCHORS.start],
    [150, TOOLTIP_ANCHORS.middle],
    [280, TOOLTIP_ANCHORS.end]
  ])('at %i of 300 px is anchored to the %s', (x, anchor) => {
    const { enter, move, tooltip } = setup();
    enter();
    wait(1000);

    move(pointerAt(x, 200));

    expect(tooltip()).toMatchObject({ x, anchor, isBelow: false });
  });

  it('goes below the pointer at the top of the plan', () => {
    const { enter, tooltip } = setup();

    enter(pointerAt(150, 5));
    wait(1000);

    expect(tooltip()).toMatchObject({ y: 5, isBelow: true });
  });
});
