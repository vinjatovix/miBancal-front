import { describe, expect, it } from 'vitest';

import {
  planTransplant,
  transplantBlock
} from '../../../../../src/pages/locations/LocationLayoutPage/hooks/transplantPlan';
import type { UnplacedCrop } from '../../../../../src/types/PlantInstance/plantPlacementTypes';
import { omitKeys } from '../../../../fixtures/omitKeys';
import { buildCropPlacementItem } from '../../../../fixtures/plantInstances/buildPlantInstance';

const TODAY = '2026-12-21';

function crop(id: string, overrides: Partial<UnplacedCrop> = {}): UnplacedCrop {
  return {
    ...buildCropPlacementItem({ id, enteredAt: '2026-12-01' }),
    ...overrides
  };
}

const NO_MARKS: ReadonlySet<string> = new Set();

function ids(crops: readonly UnplacedCrop[]): readonly string[] {
  return crops.map((item) => item.id);
}

describe('planTransplant', () => {
  it('leaves out unsaved crops', () => {
    const plan = planTransplant(
      [crop('a'), crop('b', { isNew: true })],
      NO_MARKS,
      TODAY
    );

    expect(ids(plan.items)).toEqual(['a']);
  });

  it('counts the crops that are not alive', () => {
    const plan = planTransplant(
      [
        crop('a', { growthStatus: 'harvested' }),
        crop('b', { growthStatus: 'dead' }),
        crop('c', { growthStatus: 'unknown' }),
        crop('d')
      ],
      NO_MARKS,
      TODAY
    );

    expect(plan.excluded.notLiving).toBe(3);
    expect(ids(plan.items)).toEqual(['d']);
  });

  it('counts the crops that enter their bed after today', () => {
    const plan = planTransplant(
      [crop('a', { enteredAt: '2026-12-22' }), crop('b')],
      NO_MARKS,
      TODAY
    );

    expect(plan.excluded.entersLater).toBe(1);
    expect(ids(plan.items)).toEqual(['b']);
  });

  it('uses only the marked seeds when there are some', () => {
    const plan = planTransplant(
      [crop('a'), crop('b'), crop('c')],
      new Set(['b']),
      TODAY
    );

    expect(ids(plan.items)).toEqual(['b']);
  });

  it('counts the left-out crops only among the marked seeds', () => {
    const plan = planTransplant(
      [crop('a'), crop('b', { growthStatus: 'dead' })],
      new Set(['a']),
      TODAY
    );

    expect(plan.excluded).toEqual({ notLiving: 0, entersLater: 0 });
  });

  it('accepts crops without a position', () => {
    const unplaced = omitKeys(
      buildCropPlacementItem({ id: 'a', enteredAt: '2026-12-01' }),
      ['position']
    );

    const plan = planTransplant([unplaced], NO_MARKS, TODAY);

    expect(ids(plan.items)).toEqual(['a']);
  });

  it('bounds the day between the latest entry and today', () => {
    const plan = planTransplant(
      [crop('a', { enteredAt: '2026-12-05' }), crop('b')],
      NO_MARKS,
      TODAY
    );

    expect(plan.minDay).toBe('2026-12-05');
    expect(plan.maxDay).toBe(TODAY);
  });

  it('collects the beds of the transplanted crops', () => {
    const plan = planTransplant(
      [
        crop('a', { bedId: 'bed-1' }),
        crop('b', { bedId: 'bed-2', growthStatus: 'dead' })
      ],
      NO_MARKS,
      TODAY
    );

    expect([...plan.sourceBedIds]).toEqual(['bed-1']);
  });

  it('collects the beds of the whole selection, also the left-out crops', () => {
    const plan = planTransplant(
      [
        crop('a', { bedId: 'bed-1' }),
        crop('b', { bedId: 'bed-2', growthStatus: 'dead' })
      ],
      NO_MARKS,
      TODAY
    );

    expect(plan.selectionBedIds).toEqual(new Set(['bed-1', 'bed-2']));
  });

  it.each([
    [1000, false],
    [1001, true]
  ])('with %i crops tooMany is %s', (count, expected) => {
    const crops = Array.from({ length: count }, (_, index) =>
      crop(`crop-${index}`)
    );

    expect(planTransplant(crops, NO_MARKS, TODAY).tooMany).toBe(expected);
  });
});

describe('transplantBlock', () => {
  const plan = planTransplant([crop('a')], NO_MARKS, TODAY);
  const emptyPlan = planTransplant(
    [crop('a', { enteredAt: '2026-12-25' })],
    NO_MARKS,
    TODAY
  );

  it('is empty without selection', () => {
    expect(transplantBlock(0, plan, true)).toBe('empty');
  });

  it('is unsaved with unsaved changes', () => {
    expect(transplantBlock(1, plan, true)).toBe('unsaved');
  });

  it('is noCandidates without crops to transplant', () => {
    expect(transplantBlock(1, emptyPlan, false)).toBe('noCandidates');
  });

  it('is null otherwise', () => {
    expect(transplantBlock(1, plan, false)).toBeNull();
  });
});
