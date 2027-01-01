import { describe, expect, it } from 'vitest';

import type { BedPlacement } from '../../../../src/shared/utils/bedShape/bedShapeTypes';
import { footprintsOverlap } from '../../../../src/shared/utils/bedShape/footprintOverlap';
import { bodyOf } from '../../../../src/shared/utils/bedDuplication/placementProbe';
import { findFreeBedPosition } from '../../../../src/shared/utils/bedDuplication/findFreeBedPosition';
import { greenhouseToPlacement } from '../../../../src/shared/utils/greenhouse/greenhousePlacement';

const RECTANGLE = { kind: 'rectangle' } as const;
const TRAY = { width: 54, height: 28, shape: RECTANGLE };
const BED_AT_ORIGIN: BedPlacement = {
  width: 600,
  height: 90,
  shape: RECTANGLE,
  position: { x: 0, y: 0 },
  rotation: 0
};
const GREENHOUSE_AT_ORIGIN = {
  id: 'greenhouse',
  name: 'Norte',
  width: 300,
  height: 200,
  position: { x: 20, y: 10 },
  rotation: 0
};

function overlaps(position: BedPlacement['position'], other: BedPlacement) {
  return footprintsOverlap(
    bodyOf({ ...TRAY, position, rotation: 0 }).footprint,
    bodyOf(other).footprint
  );
}

describe('findFreeBedPosition', () => {
  it('uses the origin of an empty plan', () => {
    expect(
      findFreeBedPosition({
        bed: TRAY,
        placedBeds: [],
        placedGreenhouses: [],
        frame: {}
      })
    ).toEqual({ x: 0, y: 0 });
  });

  it('avoids a bed that already stands at the origin', () => {
    const position = findFreeBedPosition({
      bed: TRAY,
      placedBeds: [BED_AT_ORIGIN],
      placedGreenhouses: [],
      frame: {}
    });

    expect(overlaps(position, BED_AT_ORIGIN)).toBe(false);
  });

  it('avoids the walls of a greenhouse', () => {
    const position = findFreeBedPosition({
      bed: TRAY,
      placedBeds: [],
      placedGreenhouses: [GREENHOUSE_AT_ORIGIN],
      frame: {}
    });

    expect(
      overlaps(position, greenhouseToPlacement(GREENHOUSE_AT_ORIGIN))
    ).toBe(false);
  });
});
