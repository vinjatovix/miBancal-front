import { describe, expect, it } from 'vitest';

import { buildMetas } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/layoutBedMetas';
import {
  buildLocationLayout,
  buildPlacedBed,
  buildUnplacedBed
} from '../../../../fixtures/locations/buildLocationLayout';

const PLACED_ID = '22222222-2222-4222-8222-222222222221';
const UNPLACED_ID = '33333333-3333-4333-8333-333333333331';
const BARE_ID = '33333333-3333-4333-8333-333333333332';

describe('buildMetas', () => {
  it('reads the environment of placed and unplaced beds', () => {
    const layout = buildLocationLayout({
      placedBeds: [
        buildPlacedBed({ id: PLACED_ID, environment: 'greenhouse' })
      ],
      unplacedBeds: [
        buildUnplacedBed({ id: UNPLACED_ID, environment: 'indoor' }),
        buildUnplacedBed({ id: BARE_ID })
      ]
    });

    const metas = buildMetas(layout);

    expect(layout.unplacedBeds[1]).not.toHaveProperty('environment');
    expect(metas.get(PLACED_ID)?.environment).toBe('greenhouse');
    expect(metas.get(UNPLACED_ID)?.environment).toBe('indoor');
    expect(metas.get(BARE_ID)?.environment).toBeUndefined();
  });
});
