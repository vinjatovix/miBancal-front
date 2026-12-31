import { describe, expect, it } from 'vitest';

import {
  openSession,
  withDestination,
  withPattern
} from '../../../../../src/pages/locations/LocationLayoutPage/hooks/transplantSession';
import { DESTINATION_PLACEMENTS } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/transplantDestinations';
import { planTransplant } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/transplantPlan';
import { BRUSH_PATTERNS } from '../../../../../src/types/PlantInstance/brushSelectionTypes';
import { buildUnplacedCrops } from '../../../../fixtures/placeManyFixtures';

const TODAY = '2026-12-21';

function sessionOf(count: number) {
  const crops = buildUnplacedCrops(Array<number>(count).fill(5));
  return openSession(planTransplant(crops, new Set(), TODAY), TODAY);
}

describe('pattern of a transplant session', () => {
  it.each([
    [12, BRUSH_PATTERNS.singleRow],
    [2, BRUSH_PATTERNS.singleRow],
    [1, BRUSH_PATTERNS.individual]
  ])('starts with %i crops in %s', (count, pattern) => {
    const session = sessionOf(count);

    expect(session.plan.items).toHaveLength(count);
    expect(session.pattern).toBe(pattern);
  });

  it('keeps the chosen pattern when the destination changes', () => {
    const session = withPattern(sessionOf(12), BRUSH_PATTERNS.doubleRow);

    const moved = withDestination(session, {
      id: 'bed-2',
      name: 'Bancal 2',
      bedType: 'raised_bed',
      locationId: 'loc-1',
      locationName: 'Huerto',
      placement: DESTINATION_PLACEMENTS.here
    });

    expect(moved.destination?.id).toBe('bed-2');
    expect(moved.pattern).toBe(BRUSH_PATTERNS.doubleRow);
  });
});
