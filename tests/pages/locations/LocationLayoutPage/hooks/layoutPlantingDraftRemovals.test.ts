import { describe, expect, it } from 'vitest';

import {
  MISTAKE_REMOVAL,
  applyRemovals,
  hasEndDay,
  withoutRemovals
} from '../../../../../src/pages/locations/LocationLayoutPage/hooks/layoutPlantingDraftRemovals';
import { CROP_END_REASONS } from '../../../../../src/types/PlantInstance/PlantInstance';
import type {
  CropRemoval,
  CropRemovals
} from '../../../../../src/types/PlantInstance/plantPlacementTypes';

const HARVESTED: CropRemoval = { reason: 'harvested', endedAt: '2026-12-06' };

describe('hasEndDay', () => {
  it.each([
    [{ reason: 'harvested', endedAt: '2026-12-06' }, true],
    [{ reason: 'dead', endedAt: '2026-12-06' }, true],
    [{ reason: 'mistake' }, false],
    [{ reason: CROP_END_REASONS.thinned, endedAt: '2026-12-06' }, true],
    [{ reason: 'not_germinated' }, false]
  ] as const)(
    'tells whether %o has the day the crop ended',
    (removal, expected) => {
      expect(hasEndDay(removal)).toBe(expected);
    }
  );
});

describe('applyRemovals', () => {
  it('records only the saved crops with their removal', () => {
    const next = applyRemovals(
      new Map(),
      ['saved-1', 'new-1', 'saved-2'],
      HARVESTED,
      new Set(['new-1'])
    );

    expect([...next]).toEqual([
      ['saved-1', HARVESTED],
      ['saved-2', HARVESTED]
    ]);
  });

  it('replaces the previous removal of a crop', () => {
    const removals: CropRemovals = new Map([['saved-1', MISTAKE_REMOVAL]]);

    const next = applyRemovals(removals, ['saved-1'], HARVESTED, new Set());

    expect(next.get('saved-1')).toEqual(HARVESTED);
    expect(removals.get('saved-1')).toEqual(MISTAKE_REMOVAL);
  });
});

describe('withoutRemovals', () => {
  it('drops the given crops', () => {
    const removals: CropRemovals = new Map([
      ['saved-1', MISTAKE_REMOVAL],
      ['saved-2', HARVESTED]
    ]);

    const next = withoutRemovals(removals, ['saved-1']);

    expect([...next.keys()]).toEqual(['saved-2']);
  });

  it('keeps the same reference when no crop was removed', () => {
    const removals: CropRemovals = new Map([['saved-1', MISTAKE_REMOVAL]]);

    expect(withoutRemovals(removals, ['other'])).toBe(removals);
  });
});
