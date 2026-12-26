import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import BedCompassHud, {
  type BedCompassHudProps
} from '../../../../src/components/beds/layout/BedCompassHud';
import { LAYOUT_MODES } from '../../../../src/components/beds/layout/utils/layoutTypes';

function renderCompass(props: Partial<BedCompassHudProps> = {}) {
  const handlers = {
    onBedRotationChange: vi.fn(),
    onNorthAngleChange: vi.fn(),
    onBedRotationStart: vi.fn(),
    onBedRotationEnd: vi.fn()
  };
  const view = render(
    <BedCompassHud
      northAngle={0}
      bedAzimuth={0}
      mode={LAYOUT_MODES.position}
      {...handlers}
      {...props}
    />
  );
  const dial = screen.getByRole('spinbutton').parentElement;
  if (!dial) throw new Error('The compass has no dial');
  const update = (next: Partial<BedCompassHudProps>) =>
    view.rerender(
      <BedCompassHud
        northAngle={0}
        bedAzimuth={0}
        mode={LAYOUT_MODES.position}
        {...handlers}
        {...next}
      />
    );
  return { ...view, ...handlers, dial, update };
}

function press(dial: HTMLElement): void {
  fireEvent.pointerDown(dial, { button: 0, clientX: 48, clientY: 0 });
}

function turnToEast(dial: HTMLElement): void {
  fireEvent.pointerMove(dial, { clientX: 96, clientY: 48 });
}

describe('BedCompassHud - bed rotation gesture', () => {
  it('notifies the start and the end once', () => {
    const { dial, onBedRotationStart, onBedRotationEnd } = renderCompass();

    press(dial);
    expect(onBedRotationStart).toHaveBeenCalledTimes(1);
    expect(onBedRotationEnd).not.toHaveBeenCalled();

    fireEvent.pointerUp(dial);
    fireEvent.lostPointerCapture(dial);
    expect(onBedRotationEnd).toHaveBeenCalledTimes(1);
  });

  it.each([true, undefined])(
    'turns the bed when isBedRotating is %s',
    (isBedRotating) => {
      const { dial, onBedRotationChange } = renderCompass({ isBedRotating });

      press(dial);
      turnToEast(dial);

      expect(onBedRotationChange).toHaveBeenCalledWith(90);
    }
  );

  it('ignores the pointer once the rotation is over', () => {
    const { dial, onBedRotationChange } = renderCompass({
      isBedRotating: false
    });

    press(dial);
    turnToEast(dial);

    expect(onBedRotationChange).not.toHaveBeenCalled();
  });

  it('does not turn the north when the bed is deselected mid-rotation', () => {
    const { dial, update, onNorthAngleChange } = renderCompass({
      isBedRotating: true
    });
    press(dial);

    update({ bedAzimuth: null, isBedRotating: false });
    turnToEast(dial);

    expect(onNorthAngleChange).not.toHaveBeenCalled();
  });

  it('forgets a press released after leaving the position mode', () => {
    const { dial, update, onBedRotationChange } = renderCompass();
    press(dial);
    update({ mode: LAYOUT_MODES.read });
    fireEvent.pointerUp(dial);
    update({ mode: LAYOUT_MODES.position });

    turnToEast(dial);

    expect(onBedRotationChange).not.toHaveBeenCalled();
  });

  it('turns the north without notifying a bed rotation', () => {
    const { dial, onNorthAngleChange, onBedRotationStart, onBedRotationEnd } =
      renderCompass({ bedAzimuth: null, isBedRotating: false });

    press(dial);
    turnToEast(dial);
    fireEvent.pointerUp(dial);

    expect(onNorthAngleChange).toHaveBeenCalledWith(90);
    expect(onBedRotationStart).not.toHaveBeenCalled();
    expect(onBedRotationEnd).not.toHaveBeenCalled();
  });
});
