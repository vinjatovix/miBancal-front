import { describe, expect, it } from 'vitest';

import {
  deriveEffectiveCorrections,
  reconcileCorrections
} from '../../../../../src/pages/locations/LocationLayoutPage/hooks/correctionReconciliation';
import {
  applyCorrections,
  applyCreatedCorrections,
  CORRECTION_SIDES,
  type CorrectedValues,
  type CropCorrections
} from '../../../../../src/pages/locations/LocationLayoutPage/hooks/layoutPlantingDraftCorrections';
import { buildEffectiveCropsByBed } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/layoutPlantingDraftOverlay';
import {
  buildCorrectionTransition,
  buildCropCorrection
} from '../../../../fixtures/plantInstances/buildCropCorrection';
import { buildCropDetails } from '../../../../fixtures/plantInstances/buildCropDetails';
import {
  buildCropPlacementItem,
  buildNewCrop
} from '../../../../fixtures/plantInstances/buildPlantInstance';

const CROP_ID = 'crop-1';
const BED_ID = 'bed-1';
const SOWN = '2026-11-07';
const PLANTED = { plantedAt: '2026-12-04' };
const LATER = { plantedAt: '2026-12-10' };
const ESTIMATED = { ...PLANTED, sownAtEstimated: true } as const;
const { from: BEFORE, to: AFTER } = CORRECTION_SIDES;
const CROP = buildCropPlacementItem({
  id: CROP_ID,
  bedId: BED_ID,
  enteredAt: SOWN
});
const PLAN = new Map([[CROP_ID, CROP]]);
const NO_REMOVALS = new Map();

function step(from: CorrectedValues, to: CorrectedValues) {
  return [buildCorrectionTransition({ from, to })];
}

const MARK = step(
  { boughtSeedling: null, seedLotId: 'lot-1' },
  { boughtSeedling: PLANTED, seedLotId: null }
);

function correction(
  base: CorrectedValues,
  changes: CorrectedValues
): CropCorrections {
  return new Map([[CROP_ID, buildCropCorrection({ base, changes })]]);
}

const MARKED = applyCorrections(new Map(), MARK, AFTER);

function reconcile(corrections: CropCorrections, server: CorrectedValues) {
  const details = new Map([[CROP_ID, buildCropDetails(server)]]);
  const { kept, lost } = reconcileCorrections(
    corrections,
    NO_REMOVALS,
    details,
    PLAN,
    '2026-12-25'
  );
  const effective = deriveEffectiveCorrections(
    corrections,
    NO_REMOVALS,
    details,
    PLAN,
    '2026-12-25'
  );
  expect(effective.get(CROP_ID)?.changes).toEqual(kept.get(CROP_ID)?.changes);
  return {
    kept: kept.get(CROP_ID)?.changes,
    lost: lost.flatMap(({ fields }) => fields)
  };
}

describe('corrections of a bought seedling', () => {
  it('marks, corrects and unmarks a crop', () => {
    const corrected = applyCorrections(
      MARKED,
      step({ boughtSeedling: PLANTED }, { boughtSeedling: ESTIMATED }),
      AFTER
    );
    expect(corrected.get(CROP_ID)).toMatchObject({
      base: { boughtSeedling: null, seedLotId: 'lot-1' },
      changes: { boughtSeedling: ESTIMATED, seedLotId: null }
    });

    const unmarked = applyCorrections(
      corrected,
      step({ boughtSeedling: ESTIMATED }, { boughtSeedling: null }),
      AFTER
    );
    expect(unmarked.get(CROP_ID)?.changes).toEqual({ seedLotId: null });
  });

  it('gives the lot back when the mark is undone', () => {
    expect(applyCorrections(MARKED, MARK, BEFORE).size).toBe(0);

    const crop = buildNewCrop({ id: CROP_ID, seedLotId: 'lot-1' });
    const [marked] = applyCreatedCorrections([crop], MARK, AFTER);
    expect(marked).toMatchObject({ boughtSeedling: PLANTED });
    expect(marked.seedLotId).toBeUndefined();
    const [undone] = applyCreatedCorrections([marked], MARK, BEFORE);
    expect(undone.boughtSeedling).toBeUndefined();
    expect(undone.seedLotId).toBe('lot-1');
  });

  it('forgets a seedling that goes back to equal data', () => {
    const corrected = applyCorrections(
      new Map(),
      step({ boughtSeedling: { ...PLANTED } }, { boughtSeedling: LATER }),
      AFTER
    );

    expect(
      applyCorrections(
        corrected,
        step({ boughtSeedling: LATER }, { boughtSeedling: { ...PLANTED } }),
        AFTER
      ).size
    ).toBe(0);
  });
});

describe('corrections of the nursery', () => {
  const FROM_SOL = { ...PLANTED, nursery: 'Vivero Sol' };

  it.each([
    ['another name', { ...PLANTED, nursery: 'Vivero Luna' }],
    ['no name', PLANTED]
  ])('keeps a seedling that only changes to %s', (_, boughtSeedling) => {
    const change = step({ boughtSeedling: FROM_SOL }, { boughtSeedling });
    const corrected = applyCorrections(new Map(), change, AFTER);
    expect(corrected.get(CROP_ID)?.changes).toEqual({ boughtSeedling });

    const savedAgain = step(
      { boughtSeedling },
      { boughtSeedling: { ...FROM_SOL } }
    );
    expect(applyCorrections(corrected, savedAgain, AFTER).size).toBe(0);
  });
});

describe('reconciliation of a bought seedling', () => {
  it('keeps the mark while the server has the starting data', () => {
    expect(
      reconcile(MARKED, { boughtSeedling: null, seedLotId: 'lot-1' })
    ).toEqual({ kept: { boughtSeedling: PLANTED, seedLotId: null }, lost: [] });
  });

  it('keeps a correction when equal data arrives in another object', () => {
    const corrections = correction(
      { boughtSeedling: ESTIMATED },
      { boughtSeedling: PLANTED }
    );

    expect(
      reconcile(corrections, { boughtSeedling: { ...ESTIMATED } })
    ).toEqual({ kept: { boughtSeedling: PLANTED }, lost: [] });
  });

  it.each<[string, CorrectedValues]>([
    ['the lot changed', { boughtSeedling: null, seedLotId: 'lot-2' }],
    ['the mark changed', { boughtSeedling: LATER, seedLotId: 'lot-1' }]
  ])('loses the mark and the removed lot together when %s', (_, server) => {
    expect(reconcile(MARKED, server)).toEqual({
      kept: undefined,
      lost: ['boughtSeedling', 'seedLotId']
    });
  });

  it('names only the seedling when the server already has no lot', () => {
    expect(
      reconcile(MARKED, { boughtSeedling: LATER, seedLotId: null })
    ).toEqual({ kept: undefined, lost: ['boughtSeedling'] });
  });

  it('keeps the mark when the lot was already removed', () => {
    expect(
      reconcile(MARKED, { boughtSeedling: null, seedLotId: null })
    ).toEqual({ kept: { boughtSeedling: PLANTED }, lost: [] });
  });

  it('forgets without notice the same mark made elsewhere', () => {
    expect(
      reconcile(MARKED, { boughtSeedling: { ...PLANTED }, seedLotId: null })
    ).toEqual({ kept: undefined, lost: [] });
  });

  it('loses a mark when the crop got a lot elsewhere', () => {
    const corrections = correction(
      { boughtSeedling: null },
      { boughtSeedling: PLANTED }
    );

    expect(
      reconcile(corrections, { boughtSeedling: null, seedLotId: 'lot-2' })
    ).toEqual({ kept: undefined, lost: ['boughtSeedling'] });
  });

  it('loses a lot when the crop became a seedling elsewhere', () => {
    const corrections = correction(
      { seedLotId: null, notes: null },
      { seedLotId: 'lot-2', notes: 'Con tutor' }
    );

    expect(
      reconcile(corrections, { boughtSeedling: PLANTED, seedLotId: null })
    ).toEqual({ kept: { notes: 'Con tutor' }, lost: ['seedLotId'] });
  });

  it.each<[string, CorrectedValues]>([
    ['the day changed', { boughtSeedling: LATER }],
    ['the mark was removed', { boughtSeedling: null }]
  ])('loses the estimated date when %s', (_, server) => {
    const corrections = correction(
      { boughtSeedling: PLANTED },
      { boughtSeedling: ESTIMATED }
    );

    expect(reconcile(corrections, server)).toEqual({
      kept: undefined,
      lost: ['boughtSeedling']
    });
  });
});

describe('entry day of a corrected seedling', () => {
  function enteredAt(
    changes: CorrectedValues,
    dates: {
      readonly plantedAt?: string;
      readonly lastTransplantAt?: string;
    } = {}
  ) {
    const corrections = new Map([
      [
        CROP_ID,
        buildCropCorrection({
          changes,
          dates: {
            sownAt: SOWN,
            plantedAt: null,
            arrivedAt: null,
            lastTransplantAt: null,
            ...dates
          }
        })
      ]
    ]);
    const crops = buildEffectiveCropsByBed(new Map([[BED_ID, [CROP]]]), PLAN, {
      created: [],
      moved: new Map(),
      removals: new Map(),
      statusChanges: new Map(),
      corrections
    });
    return crops.get(BED_ID)?.[0].enteredAt;
  }

  it('is the corrected planting day', () => {
    expect(enteredAt({ boughtSeedling: PLANTED })).toBe('2026-12-04');
    expect(
      enteredAt({ boughtSeedling: LATER }, { plantedAt: '2026-12-04' })
    ).toBe('2026-12-10');
  });

  it('goes back to the sowing day without the mark', () => {
    expect(
      enteredAt({ boughtSeedling: null }, { plantedAt: '2026-12-04' })
    ).toBe(SOWN);
  });

  it('is still the last transplant when there is one', () => {
    expect(
      enteredAt({ boughtSeedling: PLANTED }, { lastTransplantAt: '2026-12-20' })
    ).toBe('2026-12-20');
  });
});
