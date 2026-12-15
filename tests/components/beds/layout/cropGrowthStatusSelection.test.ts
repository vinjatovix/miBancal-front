import { describe, expect, it } from 'vitest';

import {
  resolveCropGrowthStatusSelection,
  summarizeCropGrowthStatuses
} from '../../../../src/components/beds/layout/cropGrowthStatusSelection';
import type { CropGrowthStatus } from '../../../../src/types/PlantInstance/PlantInstance';

describe('summarizeCropGrowthStatuses', () => {
  it('shares the status when every editable crop has the same one', () => {
    expect(summarizeCropGrowthStatuses(['dead', 'dead'])).toEqual({
      editable: ['dead', 'dead'],
      shared: 'dead',
      hasUnknown: false
    });
  });

  it('shares no status when the editable crops differ', () => {
    expect(
      summarizeCropGrowthStatuses(['planted', 'growing']).shared
    ).toBeNull();
  });

  it('leaves unknown statuses out of the editable ones', () => {
    expect(summarizeCropGrowthStatuses(['unknown', 'growing'])).toEqual({
      editable: ['growing'],
      shared: 'growing',
      hasUnknown: true
    });
  });

  it('has nothing editable when every status is unknown', () => {
    expect(summarizeCropGrowthStatuses(['unknown'])).toEqual({
      editable: [],
      shared: null,
      hasUnknown: true
    });
  });
});

describe('resolveCropGrowthStatusSelection', () => {
  it.each<[string, readonly CropGrowthStatus[], CropGrowthStatus, string]>([
    ['every crop already has it', ['dead', 'dead'], 'dead', 'ignore'],
    [
      'a living crop becomes final',
      ['dead', 'planted'],
      'harvested',
      'confirm'
    ],
    [
      'living crops change between them',
      ['seeded', 'planted'],
      'growing',
      'apply'
    ],
    ['final crops reopen', ['dead', 'harvested'], 'growing', 'apply'],
    ['final crops change between them', ['dead', 'harvested'], 'dead', 'apply']
  ])('resolves %s', (_label, current, next, expected) => {
    expect(resolveCropGrowthStatusSelection(current, next)).toBe(expected);
  });
});
