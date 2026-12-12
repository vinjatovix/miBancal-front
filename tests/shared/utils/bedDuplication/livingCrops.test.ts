import { describe, expect, it } from 'vitest';

import {
  hasLivingCrops,
  livingCropItems
} from '../../../../src/shared/utils/bedDuplication/livingCrops';
import { buildLayoutCrop } from '../../../fixtures/locations/buildLocationLayout';

const TODAY = '2026-12-12';

describe('livingCropItems', () => {
  it('keeps only seeded, planted and growing crops', () => {
    const crops = [
      buildLayoutCrop({ id: 'a', growthStatus: 'seeded' }),
      buildLayoutCrop({ id: 'b', growthStatus: 'planted' }),
      buildLayoutCrop({ id: 'c', growthStatus: 'growing' }),
      buildLayoutCrop({ id: 'd', growthStatus: 'harvested' }),
      buildLayoutCrop({ id: 'e', growthStatus: 'dead' })
    ];

    expect(livingCropItems(crops, 'raised_bed', TODAY)).toHaveLength(3);
  });

  it('keeps the plant and position of each crop', () => {
    const crop = buildLayoutCrop({
      plantId: 'plant-1',
      position: { x: 12, y: 34 }
    });

    const [item] = livingCropItems([crop], 'raised_bed', TODAY);

    expect(item.plantId).toBe('plant-1');
    expect(item.position).toEqual({ x: 12, y: 34 });
  });

  it('sows today with the initial status of a regular bed', () => {
    const crops = [
      buildLayoutCrop({ id: 'a', growthStatus: 'growing' }),
      buildLayoutCrop({ id: 'b', growthStatus: 'seeded' })
    ];

    const items = livingCropItems(crops, 'raised_bed', TODAY);

    expect(items.map((item) => item.growthStatus)).toEqual([
      'planted',
      'planted'
    ]);
    expect(items.every((item) => item.sownAt === TODAY)).toBe(true);
  });

  it('starts every crop as seeded in a seedbed', () => {
    const crops = [buildLayoutCrop({ growthStatus: 'growing' })];

    const [item] = livingCropItems(crops, 'seedbed', TODAY);

    expect(item.growthStatus).toBe('seeded');
  });

  it('falls back to the default rules without a bed type', () => {
    const [item] = livingCropItems([buildLayoutCrop()], undefined, TODAY);

    expect(item.growthStatus).toBe('planted');
  });

  it('generates unique ids on every call', () => {
    const crops = [buildLayoutCrop({ id: 'a' }), buildLayoutCrop({ id: 'b' })];

    const first = livingCropItems(crops, null, TODAY);
    const second = livingCropItems(crops, null, TODAY);
    const ids = [...first, ...second].map((item) => item.id);

    expect(new Set(ids).size).toBe(4);
  });

  it('omits the position when the crop has none', () => {
    const [item] = livingCropItems(
      [buildLayoutCrop({ position: undefined })],
      null,
      TODAY
    );

    expect('position' in item).toBe(false);
  });
});

describe('hasLivingCrops', () => {
  it('is true with at least one living crop', () => {
    expect(hasLivingCrops([buildLayoutCrop({ growthStatus: 'growing' })])).toBe(
      true
    );
  });

  it('is false with only retired crops or none', () => {
    expect(hasLivingCrops([buildLayoutCrop({ growthStatus: 'dead' })])).toBe(
      false
    );
    expect(hasLivingCrops([])).toBe(false);
  });
});
