import { describe, expect, it } from 'vitest';

import type { DraftPlacement } from '../../../../../src/components/beds/layout/utils/layoutTypes';
import { layoutRebase } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/placementRebase';
import {
  EDIT_ACTIONS,
  type EditAction
} from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useLayoutEditHistory';
import { buildGreenhouseSummary } from '../../../../fixtures/locations/buildGreenhouse';
import {
  buildLocationLayout,
  buildPlacedBed
} from '../../../../fixtures/locations/buildLocationLayout';

const BED = 'bed-1';
const GONE = 'bed-2';
const GREENHOUSE = 'greenhouse-1';

function at(x: number, y: number, rotation = 0): DraftPlacement {
  return { position: { x, y }, rotation };
}

const NORTH = at(100, 100);
const WELL = at(700, 300, 90);
const CENTRE = at(400, 400);
const SOUTH = at(500, 900);

const before = buildLocationLayout({
  placedBeds: [
    buildPlacedBed({ id: BED, position: { x: 100, y: 100 }, rotation: 0 }),
    buildPlacedBed({ id: GONE, position: { x: 100, y: 100 }, rotation: 0 })
  ],
  unplacedBeds: [],
  greenhouses: [
    buildGreenhouseSummary({
      id: GREENHOUSE,
      position: { x: 0, y: 0 },
      rotation: 0
    })
  ]
});
const after = buildLocationLayout({
  ...before,
  placedBeds: [
    buildPlacedBed({ id: BED, position: { x: 700, y: 300 }, rotation: 90 })
  ]
});

const rebase = layoutRebase(before, after);

function moveOf(
  bedId: string,
  from: DraftPlacement,
  to: DraftPlacement
): EditAction {
  return { type: EDIT_ACTIONS.moveBed, bedId, from, to };
}

describe('layoutRebase', () => {
  it('keeps what the person changed and takes the rest from the new plan', () => {
    expect(rebase.placement(BED, at(400, 400))).toEqual(at(400, 400, 90));
    expect(rebase.placement(BED, at(100, 100, 45))).toEqual(at(700, 300, 45));
    expect(rebase.placement(BED, at(400, 400, 45))).toEqual(at(400, 400, 45));
  });

  it('keeps a bed taken off the plan off the plan', () => {
    expect(rebase.placement(BED, { position: null, rotation: 0 })).toEqual({
      position: null,
      rotation: 90
    });
  });

  it('leaves pending only what still differs from the new plan', () => {
    const pending = rebase.placements(
      new Map([
        [BED, WELL],
        [GONE, CENTRE],
        [GREENHOUSE, SOUTH]
      ])
    );

    expect([...pending]).toEqual([[GREENHOUSE, SOUTH]]);
  });

  it('starts the first move from the place given by the other person', () => {
    expect(rebase.action(moveOf(BED, NORTH, CENTRE))).toEqual(
      moveOf(BED, WELL, at(400, 400, 90))
    );
  });

  it('drops the steps without effect and those of a missing bed', () => {
    expect(rebase.action(moveOf(BED, NORTH, WELL))).toBeNull();
    expect(rebase.action(moveOf(GONE, NORTH, CENTRE))).toBeNull();
    expect(
      rebase.action({
        type: EDIT_ACTIONS.placeBed,
        bedId: GONE,
        from: { position: null, rotation: 0 }
      })
    ).toBeNull();
  });

  it('keeps the rest of a group when one of its beds is missing', () => {
    const group = (moves: readonly string[]): EditAction => ({
      type: EDIT_ACTIONS.moveGroup,
      moves: moves.map((id) => ({ id, from: at(0, 0), to: SOUTH }))
    });

    expect(rebase.action(group([GREENHOUSE, GONE]))).toEqual(
      group([GREENHOUSE])
    );
    expect(rebase.action(group([GONE]))).toBeNull();
  });

  it('does not touch the steps of the crops', () => {
    const sowing: EditAction = {
      type: EDIT_ACTIONS.plant,
      cropIds: ['crop-1'],
      bedId: GONE
    };

    expect(rebase.action(sowing)).toBe(sowing);
  });
});
