import { describe, expect, it } from 'vitest';

import {
  snappedPosition,
  snapThresholdFor,
  SNAP_THRESHOLD_CM,
  SNAP_THRESHOLD_TOUCH_CM
} from '../../../../../src/components/beds/layout/utils/snapConfig';
import type { BedPlacement } from '../../../../../src/shared/utils/bedShape/bedShapeTypes';
import { buildCircleShape } from '../../../../fixtures/beds/buildBedShape';

const neighbor: BedPlacement = {
  position: { x: 0, y: 0 },
  shape: { kind: 'rectangle' },
  width: 100,
  height: 50,
  rotation: 0
};

describe('snappedPosition', () => {
  it('aligns the dragged bed edge to a nearby neighbor when enabled', () => {
    const dragged: BedPlacement = {
      position: { x: 108, y: 0 },
      shape: { kind: 'rectangle' },
      width: 100,
      height: 50,
      rotation: 0
    };

    const result = snappedPosition(dragged, [neighbor], { enabled: true });

    expect(result.x).toBeCloseTo(100);
    expect(result.y).toBeCloseTo(0);
  });

  it('has no effect when disabled', () => {
    const dragged: BedPlacement = {
      position: { x: 108, y: 0 },
      shape: { kind: 'rectangle' },
      width: 100,
      height: 50,
      rotation: 0
    };

    const result = snappedPosition(dragged, [neighbor], { enabled: false });

    expect(result).toEqual({ x: 108, y: 0 });
  });

  it('aligns on the vertical axis when the gap is below the neighbor', () => {
    const dragged: BedPlacement = {
      position: { x: 0, y: 58 },
      shape: { kind: 'rectangle' },
      width: 100,
      height: 50,
      rotation: 0
    };

    const result = snappedPosition(dragged, [neighbor], { enabled: true });

    expect(result.x).toBeCloseTo(0);
    expect(result.y).toBeCloseTo(50);
  });

  it('aligns to the left edge of a neighbor', () => {
    const dragged: BedPlacement = {
      position: { x: -108, y: 0 },
      shape: { kind: 'rectangle' },
      width: 100,
      height: 50,
      rotation: 0
    };

    const result = snappedPosition(dragged, [neighbor], { enabled: true });

    expect(result.x).toBeCloseTo(-100);
    expect(result.y).toBeCloseTo(0);
  });

  it('has no effect when no neighbor is within the threshold', () => {
    const dragged: BedPlacement = {
      position: { x: 400, y: 400 },
      shape: { kind: 'rectangle' },
      width: 100,
      height: 50,
      rotation: 0
    };

    const result = snappedPosition(dragged, [neighbor], { enabled: true });

    expect(result).toEqual({ x: 400, y: 400 });
  });

  it('snaps a coarser touch gap that the mouse threshold would miss', () => {
    const dragged: BedPlacement = {
      position: { x: 125, y: 0 },
      shape: { kind: 'rectangle' },
      width: 100,
      height: 50,
      rotation: 0
    };

    const mouseResult = snappedPosition(dragged, [neighbor], {
      enabled: true,
      threshold: snapThresholdFor('mouse')
    });
    expect(mouseResult.x).toBeCloseTo(125);

    const touchResult = snappedPosition(dragged, [neighbor], {
      enabled: true,
      threshold: snapThresholdFor('touch')
    });
    expect(touchResult.x).toBeCloseTo(100);
  });
});

describe('snapThresholdFor', () => {
  it('uses the base threshold for the mouse', () => {
    expect(snapThresholdFor('mouse')).toBe(SNAP_THRESHOLD_CM);
  });

  it('uses a more forgiving threshold for touch', () => {
    expect(snapThresholdFor('touch')).toBe(SNAP_THRESHOLD_TOUCH_CM);
    expect(SNAP_THRESHOLD_TOUCH_CM).toBeGreaterThan(SNAP_THRESHOLD_CM);
  });
});

describe('snappedPosition with bed shapes', () => {
  const round: BedPlacement = {
    shape: buildCircleShape(),
    position: { x: 0, y: 0 },
    width: 60,
    height: 60,
    rotation: 0
  };

  it('snaps against the box of a round neighbour', () => {
    const dragged: BedPlacement = {
      shape: { kind: 'rectangle' },
      position: { x: 68, y: 0 },
      width: 40,
      height: 40,
      rotation: 0
    };

    const result = snappedPosition(dragged, [round], { enabled: true });

    expect(result.x).toBeCloseTo(60);
  });
});
