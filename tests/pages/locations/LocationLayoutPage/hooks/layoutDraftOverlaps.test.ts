import { describe, expect, it } from 'vitest';

import type { DraftPlacement } from '../../../../../src/components/beds/layout/utils/layoutTypes';
import { buildMetas } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/layoutBedMetas';
import { buildLayoutPlacements } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/layoutDraftOverlaps';
import { buildGreenhouseMetas } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/layoutGreenhouseMetas';
import { buildCircleShape } from '../../../../fixtures/beds/buildBedShape';
import { buildGreenhouseSummary } from '../../../../fixtures/locations/buildGreenhouse';
import {
  buildLocationLayout,
  buildPlacedBed,
  buildUnplacedBed
} from '../../../../fixtures/locations/buildLocationLayout';

const BED_ID = '22222222-2222-4222-8222-222222222221';
const ROUND_ID = '22222222-2222-4222-8222-222222222222';
const UNPLACED_ID = '33333333-3333-4333-8333-333333333331';
const GREENHOUSE_ID = '66666666-6666-4666-8666-666666666661';

const layout = buildLocationLayout({
  placedBeds: [
    buildPlacedBed({ id: BED_ID, position: { x: 10, y: 10 }, rotation: 90 }),
    buildPlacedBed({
      id: ROUND_ID,
      shape: buildCircleShape(),
      position: { x: 300, y: 10 },
      rotation: 30
    })
  ],
  unplacedBeds: [buildUnplacedBed({ id: UNPLACED_ID })],
  greenhouses: [
    buildGreenhouseSummary({
      id: GREENHOUSE_ID,
      position: { x: 0, y: 0 },
      rotation: 0
    })
  ]
});

function build(entries: readonly (readonly [string, DraftPlacement])[]) {
  return buildLayoutPlacements(
    new Map(entries),
    buildMetas(layout),
    buildGreenhouseMetas(layout),
    layout
  );
}

describe('buildLayoutPlacements', () => {
  it('splits the draft into beds and greenhouses', () => {
    const body = build([
      [BED_ID, { position: { x: 20, y: 10 }, rotation: 0 }],
      [GREENHOUSE_ID, { position: { x: 100, y: 0 }, rotation: 0 }]
    ]);

    expect(body).toEqual({
      beds: [{ id: BED_ID, position: { x: 20, y: 10 }, rotation: 0 }],
      greenhouses: [{ id: GREENHOUSE_ID, position: { x: 100, y: 0 } }]
    });
  });

  it('only sends entries that differ from the server', () => {
    const body = build([
      [BED_ID, { position: { x: 10, y: 10 }, rotation: 90 }],
      [GREENHOUSE_ID, { position: { x: 0, y: 0 }, rotation: 45 }]
    ]);

    expect(body).toEqual({
      greenhouses: [
        { id: GREENHOUSE_ID, position: { x: 0, y: 0 }, rotation: 45 }
      ]
    });
  });

  it('omits the rotation when the effective rotation is the stored one', () => {
    const body = build([
      [BED_ID, { position: { x: 50, y: 10 }, rotation: 90 }]
    ]);

    expect(body).toEqual({
      beds: [{ id: BED_ID, position: { x: 50, y: 10 } }]
    });
  });

  it('treats the rotation of a round bed as zero', () => {
    const body = build([
      [ROUND_ID, { position: { x: 300, y: 50 }, rotation: 120 }]
    ]);

    expect(body).toEqual({
      beds: [{ id: ROUND_ID, position: { x: 300, y: 50 } }]
    });
  });

  it('sends a null position to take an item off the canvas', () => {
    const body = build([[BED_ID, { position: null, rotation: 90 }]]);

    expect(body).toEqual({ beds: [{ id: BED_ID, position: null }] });
  });

  it('ignores position differences of at most 1e-6 cm', () => {
    expect(
      build([
        [BED_ID, { position: { x: 10 + 4e-7, y: 10 - 4e-7 }, rotation: 90 }]
      ])
    ).toBeNull();
  });

  it('returns null when nothing changed', () => {
    expect(build([[UNPLACED_ID, { position: null, rotation: 0 }]])).toBeNull();
    expect(build([])).toBeNull();
  });
});
