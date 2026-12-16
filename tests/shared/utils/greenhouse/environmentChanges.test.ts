import { describe, expect, it } from 'vitest';

import { environmentChanges } from '../../../../src/shared/utils/greenhouse/environmentChanges';
import {
  buildLocationLayout,
  buildPlacedBed,
  buildUnplacedBed
} from '../../../fixtures/locations/buildLocationLayout';

const PLACED_ID = '22222222-2222-4222-8222-222222222221';
const UNPLACED_ID = '33333333-3333-4333-8333-333333333331';

function layoutWith(
  placed: Parameters<typeof buildPlacedBed>[0],
  unplaced: Parameters<typeof buildUnplacedBed>[0]
) {
  return buildLocationLayout({
    placedBeds: [buildPlacedBed({ id: PLACED_ID, name: 'Norte', ...placed })],
    unplacedBeds: [
      buildUnplacedBed({ id: UNPLACED_ID, name: 'Vivero', ...unplaced })
    ]
  });
}

describe('environmentChanges', () => {
  it('lists placed and unplaced beds that become greenhouse', () => {
    const before = layoutWith({ environment: 'outdoor' }, {});
    const after = layoutWith(
      { environment: 'greenhouse' },
      { environment: 'greenhouse' }
    );

    expect(before.unplacedBeds[0]).not.toHaveProperty('environment');
    expect(environmentChanges(before, after)).toEqual([
      { id: PLACED_ID, name: 'Norte' },
      { id: UNPLACED_ID, name: 'Vivero' }
    ]);
  });

  it('returns nothing when no environment changes', () => {
    const layout = layoutWith({ environment: 'greenhouse' }, {});

    expect(environmentChanges(layout, layout)).toEqual([]);
  });

  it('ignores a bed that leaves greenhouse', () => {
    const before = layoutWith({ environment: 'greenhouse' }, {});
    const after = layoutWith({ environment: 'outdoor' }, {});

    expect(environmentChanges(before, after)).toEqual([]);
  });

  it('ignores a bed that did not exist before', () => {
    const before = buildLocationLayout({ placedBeds: [], unplacedBeds: [] });
    const after = layoutWith({ environment: 'greenhouse' }, {});

    expect(environmentChanges(before, after)).toEqual([]);
  });
});
