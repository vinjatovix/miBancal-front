import { describe, expect, it } from 'vitest';

import { capturedBeds } from '../../../../src/shared/utils/greenhouse/carryBeds';
import { findLayoutViolations } from '../../../../src/shared/utils/greenhouse/layoutRules';
import { resizeViolation } from '../../../../src/shared/utils/greenhouse/resizeViolations';
import { buildRectangleShape } from '../../../fixtures/beds/buildBedShape';
import { buildGreenhouseSummary } from '../../../fixtures/locations/buildGreenhouse';
import {
  buildLocationLayout,
  buildPlacedBed
} from '../../../fixtures/locations/buildLocationLayout';

const NORTE = buildGreenhouseSummary({
  id: 'gh-norte',
  name: 'Norte',
  width: 600,
  height: 300,
  position: { x: 0, y: 0 },
  rotation: 0
});

const SUR = buildGreenhouseSummary({
  id: 'gh-sur',
  name: 'Sur',
  width: 400,
  height: 300,
  position: { x: 800, y: 0 },
  rotation: 0
});

function bed(id: string, name: string, x: number, y: number) {
  return buildPlacedBed({
    id,
    name,
    width: 100,
    height: 100,
    shape: buildRectangleShape(),
    position: { x, y },
    rotation: 0
  });
}

const layout = buildLocationLayout({
  placedBeds: [bed('bed-in', 'Tomates', 400, 100)],
  unplacedBeds: [],
  greenhouses: [NORTE, SUR]
});

describe('resizeViolation', () => {
  it('resizes from the origin corner along the rotated sides', () => {
    const turned = { ...NORTE, position: { x: 1000, y: 1000 }, rotation: 90 };
    const beside = buildLocationLayout({
      ...layout,
      placedBeds: [bed('bed-turned', 'Tomates', 800, 1400)]
    });
    expect(capturedBeds(turned, beside.placedBeds)).toHaveLength(1);

    expect(
      resizeViolation(turned, { width: 450, height: 300 }, beside)
    ).toEqual({ kind: 'wallCrossing', bedName: 'Tomates' });
  });

  it('names the placed bed that would cross the new wall', () => {
    expect(resizeViolation(NORTE, { width: 450, height: 300 }, layout)).toEqual(
      { kind: 'wallCrossing', bedName: 'Tomates' }
    );
  });

  it('names the placed greenhouse the new outline would overlap', () => {
    expect(resizeViolation(NORTE, { width: 900, height: 300 }, layout)).toEqual(
      { kind: 'overlap', greenhouseName: 'Sur' }
    );
  });

  it('accepts a size that leaves a bed entirely outside', () => {
    const placed = { ...NORTE, position: { x: 0, y: 0 } };
    expect(capturedBeds(placed, layout.placedBeds)).toHaveLength(1);

    expect(
      resizeViolation(NORTE, { width: 300, height: 300 }, layout)
    ).toBeNull();
  });

  it('ignores conflicts between other elements of the layout', () => {
    const crowded = buildLocationLayout({
      ...layout,
      placedBeds: [bed('bed-sur', 'Pimientos', 1150, 100)]
    });
    expect(
      findLayoutViolations({
        beds: crowded.placedBeds,
        greenhouses: [
          { ...SUR, position: { x: 800, y: 0 } },
          { ...NORTE, position: { x: 0, y: 0 } }
        ]
      }).wallCrossings
    ).toHaveLength(1);

    expect(
      resizeViolation(NORTE, { width: 500, height: 300 }, crowded)
    ).toBeNull();
  });

  it('ignores an overlap between two other greenhouses', () => {
    const oeste = buildGreenhouseSummary({
      id: 'gh-oeste',
      name: 'Oeste',
      width: 400,
      height: 300,
      position: { x: 1000, y: 100 },
      rotation: 0
    });
    const crowded = buildLocationLayout({
      ...layout,
      greenhouses: [NORTE, SUR, oeste]
    });
    expect(
      findLayoutViolations({
        beds: crowded.placedBeds,
        greenhouses: [
          { ...SUR, position: { x: 800, y: 0 } },
          { ...oeste, position: { x: 1000, y: 100 } }
        ]
      }).greenhouseOverlaps
    ).toHaveLength(1);

    expect(
      resizeViolation(NORTE, { width: 550, height: 300 }, crowded)
    ).toBeNull();
  });

  it('keeps the size it already has even if the layout breaks a rule', () => {
    const cut = buildLocationLayout({
      ...layout,
      placedBeds: [bed('bed-cut', 'Pimientos', 550, 100)]
    });
    expect(resizeViolation(NORTE, { width: 610, height: 300 }, cut)).toEqual({
      kind: 'wallCrossing',
      bedName: 'Pimientos'
    });

    expect(resizeViolation(NORTE, { width: 600, height: 300 }, cut)).toBeNull();
  });

  it('never checks a greenhouse that is not placed', () => {
    const unplaced = { ...NORTE, position: null };

    expect(
      resizeViolation(unplaced, { width: 5000, height: 5000 }, layout)
    ).toBeNull();
  });
});
