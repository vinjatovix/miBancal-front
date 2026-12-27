import { act } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { unplacedStrokeOf } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/interactionView';
import { setUpUnplacedStroke } from '../../../../test-utils/unplacedStrokeHarness';

type Setup = ReturnType<typeof setUpUnplacedStroke>;

const OUTSIDE = 500;

function strokeOf({ result }: Setup) {
  return unplacedStrokeOf(result.current.interaction.state);
}

function startStroke(): Setup {
  const setup = setUpUnplacedStroke();
  setup.down(10);
  setup.move(45);
  return setup;
}

function cancel({ result }: Setup): void {
  act(() => result.current.unplacedStroke.cancel());
}

describe('useUnplacedStroke outside the bed', () => {
  it('keeps the preview of the last point inside', () => {
    const setup = startStroke();
    const inside = setup.result.current.unplacedStroke.preview;

    setup.move(OUTSIDE);

    expect(setup.result.current.unplacedStroke.preview).toEqual(inside);
    expect(strokeOf(setup)?.current).toEqual({ x: 45, y: 50 });
  });

  it('continues the stroke back inside', () => {
    const setup = startStroke();
    setup.move(OUTSIDE);

    setup.move(60);

    expect(strokeOf(setup)).toMatchObject({
      start: { x: 10, y: 50 },
      current: { x: 60, y: 50 }
    });
  });

  it('places what the preview shows when released outside', () => {
    const setup = startStroke();
    setup.move(OUTSIDE);
    const candidates =
      setup.result.current.unplacedStroke.preview?.candidates ?? [];

    setup.up();

    expect(candidates).toHaveLength(4);
    expect(
      setup.placeUnplaced.mock.calls[0][0].map(({ position }) => position)
    ).toEqual(candidates.map(({ position }) => position));
  });
});

describe('useUnplacedStroke cancelled', () => {
  it('drops the stroke and keeps the marks', () => {
    const setup = startStroke();

    cancel(setup);

    expect(strokeOf(setup)).toBeNull();
    expect(setup.result.current.unplacedStroke.isActive).toBe(true);
    expect(setup.placeUnplaced).not.toHaveBeenCalled();
  });

  it('does not bring back the preview shown before the stroke', () => {
    const setup = setUpUnplacedStroke();
    setup.hover(10);
    setup.down(10);
    setup.move(45);

    cancel(setup);

    expect(setup.result.current.unplacedStroke.preview).toBeNull();
  });

  it('places nothing when released afterwards', () => {
    const setup = startStroke();
    cancel(setup);

    setup.up();

    expect(setup.placeUnplaced).not.toHaveBeenCalled();
  });
});
