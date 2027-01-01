import { describe, expect, it } from 'vitest';

import {
  CROP_REMOVAL_PLANS,
  planCropRetirement,
  planSeedThinning,
  REMOVAL_ERRORS,
  validateCropRetirement
} from '../../../../src/components/beds/layout/cropRetirementPlan';
import { CROP_END_REASONS } from '../../../../src/types/PlantInstance/PlantInstance';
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

  const seedbed: PlantingBed = {
    id: 'seedbed',
    width: 100,
    height: 100,
    shape: { kind: 'rectangle' },
    bedType: 'seedbed'
  };
  const openGround: PlantingBed = {
    ...seedbed,
    id: 'ground',
    bedType: 'in_ground'
  };
  const bedsById = new Map([
    [seedbed.id, seedbed],
    [openGround.id, openGround]
  ]);

  const seedOfHole = { ...savedEarly, bedId: seedbed.id, holeId: 'hole-1' };
  const looseSeed = { ...savedEarly, bedId: seedbed.id };
  const radishes = ['r1', 'r2', 'r3', 'r4'].map((id) => ({
    ...savedEarly,
    id,
    bedId: openGround.id,
    holeId: 'hole-1'
  }));

  it.each([
    ['four plants of an ordinary bed', true, radishes],
    ['a loose plant of a seedbed', true, [looseSeed]],
    ['a hole of a seedbed', false, [seedOfHole]],
    [
      'plants of a bed and a hole of a seedbed',
      false,
      [...radishes, seedOfHole]
    ]
  ])(
    'with %s allows retiring them as surplus: %s',
    (_label, canThin, crops) => {
      expect(planCropRetirement(crops, TODAY, crops, bedsById).canThin).toBe(
        canThin
      );
    }
  );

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
  it('plans to remove only the given seed between its entry and today', () => {
    expect(planSeedThinning(savedLate, TODAY)).toEqual({
      kind: CROP_REMOVAL_PLANS.thinning,
      toRemove: [savedLate],
      keepSelected: new Set(),
      canThin: true,
      minEndDay: '2026-05-10',
      maxEndDay: TODAY
    });
  });

  it.each([
    ['today', savedToday, true],
    ['after today', futureEntry, false]
  ])(
    'with a seed entering %s allows thinning it as surplus: %s',
    (_label, seed, canThin) => {
      expect(planSeedThinning(seed, TODAY)).toMatchObject({
        toRemove: [seed],
        canThin
      });
    }
  );

  it('marks an ordinary retirement as the end of a cycle', () => {
    expect(planCropRetirement([savedEarly], TODAY).kind).toBe(
      CROP_REMOVAL_PLANS.endOfCycle
    );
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
    ).toEqual({ ok: false, errors: { endedAt: REMOVAL_ERRORS.outOfRange } });
  });

  it('rejects thinning a seed before it entered its bed', () => {
    expect(
      validateCropRetirement(
        { reason: CROP_END_REASONS.thinned, endedAt: '2026-05-09' },
        planSeedThinning(savedLate, TODAY)
      )
    ).toEqual({ ok: false, errors: { endedAt: REMOVAL_ERRORS.outOfRange } });
  });

  it('needs no day for a seed that did not germinate', () => {
    expect(
      validateCropRetirement(
        { reason: CROP_END_REASONS.notGerminated, endedAt: '' },
        planSeedThinning(futureEntry, TODAY)
      )
    ).toEqual({
      ok: true,
      retirement: { reason: CROP_END_REASONS.notGerminated }
    });
  });

  it('reports both errors at once', () => {
    expect(validateCropRetirement({ reason: null, endedAt: '' }, plan)).toEqual(
      { ok: false, errors: { reason: 'required', endedAt: 'outOfRange' } }
    );
  });
});
