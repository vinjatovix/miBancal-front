import { describe, expect, it } from 'vitest';

import type { CropStayEndReason } from '../../src/types/PlantInstance/CropHistory';
import type { CropEndReason } from '../../src/types/PlantInstance/PlantInstance';
import { validateSchema } from './openApiContract';

const REMOVAL_REASONS: Record<CropEndReason, true> = {
  harvested: true,
  dead: true,
  mistake: true,
  not_germinated: true,
  thinned: true
};

const STAY_REASONS: Record<CropStayEndReason, true> = {
  ...REMOVAL_REASONS,
  transplanted: true,
  handed_over: true
};

describe('reasons why a crop leaves its bed', () => {
  it.each(Object.keys(REMOVAL_REASONS))('lets a removal send %s', (reason) => {
    expect(validateSchema('CropEndReason', reason)).toEqual([]);
  });

  it.each(Object.keys(STAY_REASONS))('reads %s in the history', (reason) => {
    expect(validateSchema('CropStayEndReason', reason)).toEqual([]);
  });

  it('refuses a handover as the reason of a removal', () => {
    expect(validateSchema('CropEndReason', 'handed_over')).not.toEqual([]);
  });
});
