import { describe, expect, it } from 'vitest';

import { buildTransplantLayer } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/transplantLayerModel';
import {
  placeWithGesture,
  unplaceCrop
} from '../../../../../src/pages/locations/LocationLayoutPage/hooks/transplantPlacementState';
import { planTransplant } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/transplantPlan';
import {
  openSession,
  type ResolvedPlacementContext
} from '../../../../../src/pages/locations/LocationLayoutPage/hooks/transplantSession';
import { buildResolvedBed } from '../../../../fixtures/layoutTouchFixtures';
import { omitKeys } from '../../../../fixtures/omitKeys';
import { buildCropPlacementItem } from '../../../../fixtures/plantInstances/buildPlantInstance';

const TODAY = '2026-12-21';
const START = { x: 20, y: 20 };

function sourceCrop(id: string) {
  return omitKeys(
    buildCropPlacementItem({ id, bedId: 'source', vitalRadius: 10 }),
    ['position']
  );
}

describe('buildTransplantLayer', () => {
  it('previews a stroke around the transplant crops already placed', () => {
    const plan = planTransplant(
      [sourceCrop('first'), sourceCrop('second')],
      new Set(),
      TODAY
    );
    const context: ResolvedPlacementContext = {
      bed: buildResolvedBed({ id: 'destination', bedType: 'raised_bed' }),
      destinationCrops: [],
      items: plan.items
    };
    const opened = openSession(plan, TODAY);
    const gesture = { kind: 'point', at: START } as const;
    const placement = unplaceCrop(
      placeWithGesture(opened.placement, context, gesture),
      context,
      'second'
    );
    const committed = placeWithGesture(placement, context, gesture);

    const layer = buildTransplantLayer(
      { ...opened, placement },
      context,
      gesture,
      null
    );

    expect(layer?.candidates.map((candidate) => candidate.position)).toEqual([
      committed.positions.get('second')
    ]);
  });

  function placedSession() {
    const plan = planTransplant(
      [sourceCrop('first'), sourceCrop('second')],
      new Set(),
      TODAY
    );
    const context: ResolvedPlacementContext = {
      bed: buildResolvedBed({ id: 'destination', bedType: 'raised_bed' }),
      destinationCrops: [],
      items: plan.items
    };
    const session = {
      ...openSession(plan, TODAY),
      placement: {
        pending: [],
        positions: new Map([
          ['first', { x: 20, y: 20 }],
          ['second', { x: 60, y: 20 }]
        ]),
        conflicts: new Map([['second', 'collision' as const]])
      }
    };
    return { session, context };
  }

  it('paints the dragged crop under the pointer and flags the conflicts', () => {
    const { session, context } = placedSession();

    const layer = buildTransplantLayer(session, context, null, {
      cropId: 'first',
      position: { x: 5, y: 7 }
    });

    expect(layer?.placed).toEqual([
      {
        id: 'first',
        position: { x: 5, y: 7 },
        vitalRadius: 10,
        hasConflict: false
      },
      {
        id: 'second',
        position: { x: 60, y: 20 },
        vitalRadius: 10,
        hasConflict: true
      }
    ]);
    expect(layer?.directrix).toBeNull();
  });

  it('draws the line of the gesture', () => {
    const { session, context } = placedSession();

    const layer = buildTransplantLayer(
      session,
      context,
      { kind: 'line', from: { x: 10, y: 10 }, to: { x: 40, y: 50 } },
      null
    );

    expect(layer?.directrix).toEqual({
      start: { x: 10, y: 10 },
      end: { x: 40, y: 50 },
      lengthCm: 50,
      unitVector: { x: 0.6, y: 0.8 },
      normalVector: { x: -0.8, y: 0.6 }
    });
  });

  it('paints nothing without a session', () => {
    const { context } = placedSession();

    expect(buildTransplantLayer(null, context, null, null)).toBeNull();
  });
});
