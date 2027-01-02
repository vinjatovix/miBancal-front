import {
  cropPresenceOf,
  sharedPresenceOf
} from '../../../src/shared/utils/cropPresence';
import { buildCropPlacementItem } from '../../fixtures/plantInstances/buildPlantInstance';

const TODAY = '2027-01-02';
const planted = buildCropPlacementItem({ enteredAt: TODAY });
const planned = buildCropPlacementItem({ enteredAt: '2027-01-03' });
const dead = buildCropPlacementItem({ growthStatus: 'dead' });
const harvested = buildCropPlacementItem({ growthStatus: 'harvested' });

describe('crop presence', () => {
  it.each([
    [planted, 'planted'],
    [planned, 'planned'],
    [dead, 'toRemove'],
    [harvested, 'toRemove']
  ])('tells how a plant is in the bed', (crop, presence) => {
    expect(cropPresenceOf(crop, TODAY)).toBe(presence);
  });

  it.each([
    [[dead, planned, planted], 'planted'],
    [[dead, planned], 'planned'],
    [[dead, harvested], 'toRemove']
  ])('shows a shared hole by its most present plant', (crops, presence) => {
    expect(sharedPresenceOf(crops, TODAY)).toBe(presence);
  });
});
