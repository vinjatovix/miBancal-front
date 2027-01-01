import { describe, expect, it } from 'vitest';

import {
  unplacedGroupsOf,
  unplacedTotal
} from '../../../../../src/pages/locations/LocationLayoutPage/hooks/unplacedGroups';
import type { UnplacedCrop } from '../../../../../src/types/PlantInstance/plantPlacementTypes';

const BEDS = [
  { id: 'bed-1', name: 'Suelo' },
  { id: 'bed-2', name: 'Arriate' }
];

function unplacedCrop(id: string, bedId: string): UnplacedCrop {
  return {
    id,
    bedId,
    plantId: 'plant-1',
    commonName: 'Tomate',
    vitalRadius: 20,
    growthStatus: 'planted',
    version: 1
  };
}

const TWO_IN_FIRST = [
  unplacedCrop('crop-1', 'bed-1'),
  unplacedCrop('crop-2', 'bed-1')
];

describe('unplacedGroupsOf', () => {
  it('groups the crops by bed with the name of each one', () => {
    const groups = unplacedGroupsOf(BEDS, new Map([['bed-1', TWO_IN_FIRST]]));

    expect(groups).toEqual([
      {
        bedId: 'bed-1',
        bedName: 'Suelo',
        crops: [
          { id: 'crop-1', plantName: 'Tomate' },
          { id: 'crop-2', plantName: 'Tomate' }
        ]
      },
      { bedId: 'bed-2', bedName: 'Arriate', crops: [] }
    ]);
  });
});

describe('unplacedTotal', () => {
  it('adds the crops of every bed', () => {
    const groups = unplacedGroupsOf(
      BEDS,
      new Map([
        ['bed-1', TWO_IN_FIRST],
        ['bed-2', [unplacedCrop('crop-3', 'bed-2')]]
      ])
    );

    expect(unplacedTotal(groups)).toBe(3);
  });

  it('leaves out the crops of a bed that is not on the plan', () => {
    const groups = unplacedGroupsOf(
      BEDS,
      new Map([
        ['bed-1', TWO_IN_FIRST],
        ['bed-off', [unplacedCrop('crop-4', 'bed-off')]]
      ])
    );

    expect(unplacedTotal(groups)).toBe(2);
  });
});
