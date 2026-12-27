import { describe, expect, it } from 'vitest';

import {
  planCropRetirement,
  planSeedThinning,
  validateCropRetirement
} from '../../../../src/components/beds/layout/cropRetirementPlan';
import type { PlantingBed } from '../../../../src/types/PlantInstance/plantPlacementTypes';
import { omitKeys } from '../../../fixtures/omitKeys';
import { buildCropPlacementItem } from '../../../fixtures/plantInstances/buildPlantInstance';

const TODAY = '2026-12-06';

const savedEarly = buildCropPlacementItem({
  id: 'saved-early',
  enteredAt: '2026-03-01',
  growthStatus: 'growing'
});
const savedLate = buildCropPlacementItem({
  id: 'saved-late',
  enteredAt: '2026-05-10',
  growthStatus: 'growing'
});
const savedToday = buildCropPlacementItem({
  id: 'saved-today',
  enteredAt: TODAY,
  growthStatus: 'planted'
});
const futureEntry = buildCropPlacementItem({
  id: 'future',
  enteredAt: '2026-12-20',
  growthStatus: 'seeded'
});
const unsaved = buildCropPlacementItem({
  id: 'new',
  isNew: true,
  growthStatus: 'planted'
});

function ids(crops: readonly { readonly id: string }[]): readonly string[] {
  return crops.map((crop) => crop.id);
}

describe('planCropRetirement', () => {
  it('splits the selection into retirable, unsaved and future entry crops', () => {
    const plan = planCropRetirement(
      [savedEarly, unsaved, futureEntry, savedLate],
      TODAY
    );

    expect(ids(plan.retirable)).toEqual(['saved-early', 'saved-late']);
    expect(ids(plan.unsaved)).toEqual(['new']);
    expect(ids(plan.futureEntry)).toEqual(['future']);
    expect(ids(plan.toRemove)).toEqual(['saved-early', 'saved-late', 'new']);
    expect([...plan.keepSelected]).toEqual(['future']);
    expect(plan.canRetire).toBe(true);
  });

  it('bounds the end day between the latest entry of the retirable crops and today', () => {
    const plan = planCropRetirement(
      [savedEarly, savedLate, futureEntry],
      TODAY
    );

    expect(plan.minEndDay).toBe('2026-05-10');
    expect(plan.maxEndDay).toBe(TODAY);
  });

  it('allows only today for a crop that entered its bed today', () => {
    const plan = planCropRetirement([savedToday], TODAY);

    expect(plan.minEndDay).toBe(TODAY);
    expect(plan.maxEndDay).toBe(TODAY);
    expect(plan.canRetire).toBe(true);
  });

  it.each([
    ['only new crops', [unsaved]],
    ['only crops entering after today', [futureEntry]],
    ['new crops and crops entering after today', [unsaved, futureEntry]],
    ['no crops', []]
  ])('cannot retire %s', (_label, selected) => {
    const plan = planCropRetirement(selected, TODAY);

    expect(plan.canRetire).toBe(false);
    expect(plan.minEndDay).toBeNull();
  });

  it('keeps nothing selected when every crop leaves the plan', () => {
    const plan = planCropRetirement([savedEarly, unsaved], TODAY);

    expect(plan.keepSelected.size).toBe(0);
  });

  it.each(['harvested', 'dead'] as const)(
    'proposes %s when every selected crop has that status',
    (growthStatus) => {
      const plan = planCropRetirement(
        [
          { ...savedEarly, growthStatus },
          { ...unsaved, growthStatus }
        ],
        TODAY
      );

      expect(plan.proposedReason).toBe(growthStatus);
    }
  );

  it.each([
    ['a living status', [savedEarly]],
    [
      'different final statuses',
      [
        { ...savedEarly, growthStatus: 'harvested' as const },
        { ...savedLate, growthStatus: 'dead' as const }
      ]
    ],
    [
      'a final and a living status',
      [{ ...savedEarly, growthStatus: 'harvested' as const }, savedLate]
    ]
  ])('proposes no reason with %s', (_label, selected) => {
    expect(planCropRetirement(selected, TODAY).proposedReason).toBeNull();
  });

  it('retires an unplaced seed of a seedbed alone, without the placed seeds of its hole', () => {
    const placedSeed = buildCropPlacementItem({
      id: 'placed-seed',
      bedId: 'seedbed',
      holeId: 'hole-1',
      enteredAt: '2026-03-01',
      growthStatus: 'seeded'
    });
    const unplacedSeed = omitKeys({ ...placedSeed, id: 'unplaced-seed' }, [
      'position'
    ]);
    const seedbed: PlantingBed = {
      id: 'seedbed',
      width: 100,
      height: 100,
      shape: { kind: 'rectangle' },
      bedType: 'seedbed'
    };
    const bedsById = new Map([[seedbed.id, seedbed]]);

    const plan = planCropRetirement(
      [unplacedSeed],
      TODAY,
      [placedSeed],
      bedsById
    );

    expect(ids(plan.retirable)).toEqual(['unplaced-seed']);
  });
});

describe('planSeedThinning', () => {
  it.each([
    ['already in the bed', savedLate],
    ['entering after today', futureEntry]
  ])('plans to remove only the given seed when it is %s', (_label, seed) => {
    expect(planSeedThinning(seed)).toEqual({
      kind: 'thinning',
      toRemove: [seed],
      keepSelected: new Set()
    });
  });

  it('marks an ordinary retirement as the end of a cycle', () => {
    expect(planCropRetirement([savedEarly], TODAY).kind).toBe('endOfCycle');
  });
});

describe('validateCropRetirement', () => {
  const plan = planCropRetirement([savedEarly, savedLate], TODAY);

  it('returns the retirement when reason and day are valid', () => {
    expect(
      validateCropRetirement({ reason: 'dead', endedAt: '2026-06-01' }, plan)
    ).toEqual({
      ok: true,
      retirement: { reason: 'dead', endedAt: '2026-06-01' }
    });
  });

  it.each(['2026-05-10', TODAY])('accepts the bound day %s', (endedAt) => {
    expect(
      validateCropRetirement({ reason: 'harvested', endedAt }, plan).ok
    ).toBe(true);
  });

  it('asks for a reason', () => {
    expect(
      validateCropRetirement({ reason: null, endedAt: TODAY }, plan)
    ).toEqual({ ok: false, errors: { reason: 'required' } });
  });

  it.each([
    ['empty', ''],
    ['before the latest entry', '2026-05-09'],
    ['after today', '2026-12-07']
  ])('rejects an end day %s', (_label, endedAt) => {
    expect(
      validateCropRetirement({ reason: 'harvested', endedAt }, plan)
    ).toEqual({ ok: false, errors: { endedAt: 'outOfRange' } });
  });

  it('reports both errors at once', () => {
    expect(validateCropRetirement({ reason: null, endedAt: '' }, plan)).toEqual(
      { ok: false, errors: { reason: 'required', endedAt: 'outOfRange' } }
    );
  });
});
