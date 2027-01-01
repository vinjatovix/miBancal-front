import { describe, expect, it } from 'vitest';

import {
  bedIdByCropOf,
  withinOneBed
} from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/oneBedSelection';

const BED_BY_CROP = new Map([
  ['a1', 'bed-a'],
  ['a2', 'bed-a'],
  ['b1', 'bed-b'],
  ['b2', 'bed-b']
]);

describe('bedIdByCropOf', () => {
  it('gives the bed of the placed and of the unplaced crops', () => {
    expect(
      bedIdByCropOf(
        new Map([['bed-a', [{ id: 'a1' }, { id: 'a2' }]]]),
        new Map([['bed-b', [{ id: 'b1' }]]])
      )
    ).toEqual(
      new Map([
        ['a1', 'bed-a'],
        ['a2', 'bed-a'],
        ['b1', 'bed-b']
      ])
    );
  });
});

describe('withinOneBed', () => {
  it.each([
    {
      name: 'a crop of another bed joins',
      previous: ['a1', 'a2'],
      next: ['a1', 'a2', 'b1'],
      kept: ['b1']
    },
    {
      name: 'several crops of another bed join',
      previous: ['a1'],
      next: ['a1', 'b1', 'b2'],
      kept: ['b1', 'b2']
    },
    {
      name: 'crops of two beds join at once and its crop is the last one',
      previous: [],
      next: ['a1', 'b1'],
      kept: ['b1']
    }
  ])('keeps only the new bed when $name', ({ previous, next, kept }) => {
    expect(withinOneBed(new Set(previous), new Set(next), BED_BY_CROP)).toEqual(
      new Set(kept)
    );
  });

  it.each([
    {
      name: 'a crop of the same bed joins',
      previous: ['a1'],
      next: ['a1', 'a2']
    },
    { name: 'a crop leaves', previous: ['a1', 'a2'], next: ['a2'] },
    { name: 'nothing changes', previous: ['a1'], next: ['a1'] },
    { name: 'everything leaves', previous: ['a1'], next: [] },
    {
      name: 'crops just created replace it',
      previous: ['a1'],
      next: ['n1', 'n2']
    }
  ])('returns the same selection when $name', ({ previous, next }) => {
    const selection: ReadonlySet<string> = new Set(next);

    expect(withinOneBed(new Set(previous), selection, BED_BY_CROP)).toBe(
      selection
    );
  });
});
