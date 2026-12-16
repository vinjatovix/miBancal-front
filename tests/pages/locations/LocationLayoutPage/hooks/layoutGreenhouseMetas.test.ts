import { describe, expect, it } from 'vitest';

import {
  buildGreenhouseMetas,
  resolvePlacedGreenhouses
} from '../../../../../src/pages/locations/LocationLayoutPage/hooks/layoutGreenhouseMetas';
import { buildGreenhouseSummary } from '../../../../fixtures/locations/buildGreenhouse';
import { buildLocationLayout } from '../../../../fixtures/locations/buildLocationLayout';

const PLACED_ID = '66666666-6666-4666-8666-666666666661';
const UNPLACED_ID = '66666666-6666-4666-8666-666666666662';

const layout = buildLocationLayout({
  greenhouses: [
    buildGreenhouseSummary({ id: PLACED_ID, name: 'Norte' }),
    buildGreenhouseSummary({
      id: UNPLACED_ID,
      name: 'Sur',
      width: 400,
      height: 200,
      position: null
    })
  ]
});

describe('buildGreenhouseMetas', () => {
  it('keeps the id, name and size of every greenhouse', () => {
    const metas = buildGreenhouseMetas(layout);

    expect([...metas.values()]).toEqual([
      { id: PLACED_ID, name: 'Norte', width: 600, height: 300 },
      { id: UNPLACED_ID, name: 'Sur', width: 400, height: 200 }
    ]);
  });
});

describe('resolvePlacedGreenhouses', () => {
  it('returns the greenhouses placed in the draft with its position and rotation', () => {
    const placements = new Map([
      [PLACED_ID, { position: { x: 40, y: 50 }, rotation: 90 }],
      [UNPLACED_ID, { position: null, rotation: 0 }]
    ]);

    expect(
      resolvePlacedGreenhouses(buildGreenhouseMetas(layout), placements)
    ).toEqual([
      {
        id: PLACED_ID,
        name: 'Norte',
        width: 600,
        height: 300,
        position: { x: 40, y: 50 },
        rotation: 90
      }
    ]);
  });
});
