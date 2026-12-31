import { describe, expect, it } from 'vitest';

import { buildTransplantLayer } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/transplantLayerModel';
import {
  placeWithStroke,
  unplaceCrop
} from '../../../../../src/pages/locations/LocationLayoutPage/hooks/transplantPlacementState';
import { planTransplant } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/transplantPlan';
import {
  openSession,
  type ResolvedPlacementContext
} from '../../../../../src/pages/locations/LocationLayoutPage/hooks/transplantSession';
import { BRUSH_PATTERNS } from '../../../../../src/types/PlantInstance/brushSelectionTypes';
import { buildResolvedBed } from '../../../../fixtures/layoutTouchFixtures';
import { omitKeys } from '../../../../fixtures/omitKeys';
import { buildCropPlacementItem } from '../../../../fixtures/plantInstances/buildPlantInstance';

const TODAY = '2026-12-21';
const STROKE = { start: { x: 20, y: 20 }, current: { x: 80, y: 20 } };
const PATTERN = BRUSH_PATTERNS.singleRow;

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
    const placement = unplaceCrop(
      placeWithStroke(opened.placement, context, PATTERN, STROKE),
      context,
      'second'
    );
    const committed = placeWithStroke(placement, context, PATTERN, STROKE);

    const layer = buildTransplantLayer(
      { ...opened, placement },
      context,
      STROKE,
      null
    );

    expect(
      layer?.candidates.map(({ position, isValid }) => ({ position, isValid }))
    ).toEqual([
      { position: committed.positions.get('second'), isValid: true },
      { position: STROKE.start, isValid: false }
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

  it('draws the line of the stroke', () => {
    const { session, context } = placedSession();

    const layer = buildTransplantLayer(
      session,
      context,
      { start: { x: 10, y: 10 }, current: { x: 40, y: 50 } },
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
