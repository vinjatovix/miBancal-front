import { describe, expect, it } from 'vitest';

import { pendingOrigin } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/transplantPending';
import { planTransplant } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/transplantPlan';
import { openSession } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/transplantSession';
import { buildCropPlacementItem } from '../../../../fixtures/plantInstances/buildPlantInstance';

const TODAY = '2026-12-21';
const BEDS = [
  { id: 'seedbed', name: 'Semillero 1' },
  { id: 'pot', name: 'Maceta azul' }
];

function sessionWithPending(pending: readonly string[]) {
  const crops = [
    ['lettuce', 'seedbed'],
    ['onion', 'seedbed'],
    ['pepper', 'pot']
  ].map(([id, bedId]) =>
    buildCropPlacementItem({ id, bedId, enteredAt: '2026-12-01' })
  );
  const session = openSession(planTransplant(crops, new Set(), TODAY), TODAY);
  return { ...session, placement: { ...session.placement, pending } };
}

describe('pendingOrigin', () => {
  it('names the bed that all the crops left come from', () => {
    expect(pendingOrigin(sessionWithPending(['lettuce', 'onion']), BEDS)).toBe(
      'Semillero 1'
    );
  });

  it('names no bed when the crops left come from two', () => {
    expect(
      pendingOrigin(sessionWithPending(['onion', 'pepper']), BEDS)
    ).toBeNull();
  });
});
