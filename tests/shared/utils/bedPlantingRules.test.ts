import { describe, expect, it } from 'vitest';

import {
  occupiesSamePosition,
  plantingRulesFor
} from '../../../src/shared/utils/bedPlantingRules';

describe('plantingRulesFor', () => {
  it('relaxes spacing and brushes in a seedbed and sows seeds', () => {
    expect(plantingRulesFor('seedbed')).toEqual({
      enforcesSpacing: false,
      allowsBrushPatterns: false,
      initialGrowthStatus: 'seeded'
    });
  });

  it.each(['in_ground', 'raised_bed', 'container', undefined, null] as const)(
    'keeps the usual rules for %s',
    (bedType) => {
      expect(plantingRulesFor(bedType)).toEqual({
        enforcesSpacing: true,
        allowsBrushPatterns: true,
        initialGrowthStatus: 'planted'
      });
    }
  );
});

describe('occupiesSamePosition', () => {
  it('matches only the exact same point', () => {
    expect(occupiesSamePosition({ x: 1, y: 1 }, { x: 1, y: 1 })).toBe(true);
    expect(occupiesSamePosition({ x: 1, y: 1 }, { x: 1, y: 1.0000001 })).toBe(
      false
    );
    expect(occupiesSamePosition({ x: 2, y: 1 }, { x: 1, y: 1 })).toBe(false);
  });
});
