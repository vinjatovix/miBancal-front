import { describe, expect, it } from 'vitest';

import {
  buildCropSetSections,
  resolveCropSetPlants
} from '../../../../src/pages/cultivationLog/utils/cropSetGroups';
import type { LogCropGroup } from '../../../../src/pages/cultivationLog/utils/logGarden';

describe('cropSetGroups', () => {
  const activeTomato: LogCropGroup = {
    key: 'active-tomato',
    bedId: 'bed-1',
    variety: 'Cherokee',
    crops: [
      {
        id: 'tomato-1',
        bedId: 'bed-1',
        plantId: 'plant-tomato',
        variety: 'Cherokee',
        sownAt: '2026-04-01',
        isLiving: true,
        isRetired: false,
        isOffered: true
      }
    ]
  };

  const retiredTomatoSameVariety: LogCropGroup = {
    key: 'retired-tomato-same',
    bedId: 'bed-1',
    variety: 'Cherokee',
    crops: [
      {
        id: 'tomato-retired-1',
        bedId: 'bed-1',
        plantId: 'plant-tomato',
        variety: 'Cherokee',
        sownAt: '2026-04-01',
        lastKnownDay: '2026-05-10',
        isLiving: false,
        isRetired: true,
        isOffered: false
      }
    ]
  };

  const retiredTomatoUnknownVariety: LogCropGroup = {
    key: 'retired-tomato-unknown',
    bedId: 'bed-1',
    variety: undefined,
    crops: [
      {
        id: 'tomato-retired-2',
        bedId: 'bed-1',
        plantId: 'plant-tomato',
        variety: undefined,
        sownAt: '2026-04-01',
        lastKnownDay: '2026-05-10',
        isLiving: false,
        isRetired: true,
        isOffered: false
      }
    ]
  };

  it('merges retired group with active group of identical species and variety', () => {
    const sections = buildCropSetSections(
      [activeTomato],
      [retiredTomatoSameVariety],
      '2026-05-01',
      'bed-1'
    );

    expect(sections.active).toHaveLength(1);
    expect(sections.active[0].crops).toHaveLength(2);
    expect(sections.retired).toHaveLength(0);
  });

  it('keeps retired group separate when its variety is unknown and active group has variety', () => {
    const sections = buildCropSetSections(
      [activeTomato],
      [retiredTomatoUnknownVariety],
      '2026-05-01',
      'bed-1'
    );

    expect(sections.active).toHaveLength(1);
    expect(sections.active[0].crops).toHaveLength(1);
    expect(sections.retired).toHaveLength(1);
    expect(sections.retired[0].key).toBe('retired-tomato-unknown');
  });

  it('resolves plant ids for a merged crop set', () => {
    const plantIds = resolveCropSetPlants(
      [activeTomato],
      [retiredTomatoSameVariety],
      'active-tomato',
      'bed-1',
      '2026-05-01'
    );

    expect(plantIds).toEqual(['tomato-1', 'tomato-retired-1']);
  });
});
