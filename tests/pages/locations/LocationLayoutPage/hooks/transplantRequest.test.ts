import { describe, expect, it } from 'vitest';

import { planTransplant } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/transplantPlan';
import { buildTransplantRequest } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/transplantRequest';
import { buildCropPlacementItem } from '../../../../fixtures/plantInstances/buildPlantInstance';

const TODAY = '2026-12-21';
const TARGET = 'bed-target';

const plan = planTransplant(
  [
    buildCropPlacementItem({ id: 'b', version: 4, enteredAt: '2026-12-01' }),
    buildCropPlacementItem({ id: 'a', version: 2, enteredAt: '2026-12-01' })
  ],
  new Set(),
  TODAY
);

describe('buildTransplantRequest', () => {
  it('keeps the order of the plan items', () => {
    const request = buildTransplantRequest(
      plan.items,
      TARGET,
      TODAY,
      new Map()
    );

    expect(request.items.map((item) => item.id)).toEqual(['b', 'a']);
  });

  it('sends id, version and the same target bed for each item', () => {
    const request = buildTransplantRequest(
      plan.items,
      TARGET,
      TODAY,
      new Map()
    );

    expect(request.items).toEqual([
      { id: 'b', version: 4, bedId: TARGET },
      { id: 'a', version: 2, bedId: TARGET }
    ]);
  });

  it('adds a position only to the placed crops', () => {
    const request = buildTransplantRequest(
      plan.items,
      TARGET,
      TODAY,
      new Map([['a', { x: 5, y: 6 }]])
    );

    expect(request.items[0]).not.toHaveProperty('position');
    expect(request.items[1]).toEqual({
      id: 'a',
      version: 2,
      bedId: TARGET,
      position: { x: 5, y: 6 }
    });
  });

  it('leaves out the crops that do not travel', () => {
    const request = buildTransplantRequest(
      plan.items.filter((crop) => crop.id === 'a'),
      TARGET,
      TODAY,
      new Map([['a', { x: 5, y: 6 }]])
    );

    expect(request.items).toEqual([
      { id: 'a', version: 2, bedId: TARGET, position: { x: 5, y: 6 } }
    ]);
  });

  it('sends no extra fields', () => {
    const request = buildTransplantRequest(
      plan.items,
      TARGET,
      TODAY,
      new Map()
    );

    expect(Object.keys(request)).toEqual(['transplantedAt', 'items']);
    expect(request.transplantedAt).toBe(TODAY);
  });
});
