import { describe, expect, it } from 'vitest';

import {
  applyCorrections,
  applyCreatedCorrections,
  CORRECTION_SIDES,
  withoutCorrections,
  type CropCorrections,
  type CropCorrectionTransition
} from '../../../../../src/pages/locations/LocationLayoutPage/hooks/layoutPlantingDraftCorrections';
import { CROP_END_REASONS } from '../../../../../src/types/PlantInstance/PlantInstance';
import type {
  CropRemoval,
  NewCrop
} from '../../../../../src/types/PlantInstance/plantPlacementTypes';
import {
  deriveEffectiveCorrections,
  reconcileCorrections
} from '../../../../../src/pages/locations/LocationLayoutPage/hooks/correctionReconciliation';
import {
  buildCorrectionTransition,
  CORRECTED_SOWING_DAY,
  SAVED_SOWING_DAY
} from '../../../../fixtures/plantInstances/buildCropCorrection';
import { buildCropDetails } from '../../../../fixtures/plantInstances/buildCropDetails';
import {
  buildCropPlacementItem,
  buildNewCrop
} from '../../../../fixtures/plantInstances/buildPlantInstance';

const CROP_ID = 'crop-1';
const OTHER_DAY = '2026-12-10';
const NO_CORRECTIONS: CropCorrections = new Map();
const NO_REMOVALS: ReadonlyMap<string, CropRemoval> = new Map();
const { from: BEFORE, to: AFTER } = CORRECTION_SIDES;

function transition(
  overrides: Partial<CropCorrectionTransition> = {}
): CropCorrectionTransition {
  return buildCorrectionTransition({ version: 3, ...overrides });
}

function corrected(...sides: readonly CropCorrectionTransition[]) {
  return applyCorrections(NO_CORRECTIONS, sides, AFTER);
}

function plan(version = 3) {
  return new Map([[CROP_ID, buildCropPlacementItem({ id: CROP_ID, version })]]);
}

function loaded(sownAt: string, version = 3) {
  return new Map([[CROP_ID, buildCropDetails({ sownAt, version })]]);
}

describe('applyCorrections', () => {
  it('stores the starting value, the new one, the dates and the version', () => {
    expect(corrected(transition()).get(CROP_ID)).toEqual({
      cropName: 'Tomate',
      base: { sownAt: SAVED_SOWING_DAY },
      changes: { sownAt: CORRECTED_SOWING_DAY },
      dates: {
        sownAt: SAVED_SOWING_DAY,
        plantedAt: null,
        arrivedAt: null,
        lastTransplantAt: null
      },
      version: 3
    });
  });

  it('keeps the first starting value when the crop is corrected again', () => {
    const again = transition({
      from: { sownAt: CORRECTED_SOWING_DAY },
      to: { sownAt: OTHER_DAY }
    });

    expect(corrected(transition(), again).get(CROP_ID)).toMatchObject({
      base: { sownAt: SAVED_SOWING_DAY },
      changes: { sownAt: OTHER_DAY }
    });
  });

  it('drops the correction when the value goes back to the starting one', () => {
    const reverted = applyCorrections(
      corrected(transition()),
      [transition()],
      BEFORE
    );

    expect(reverted.has(CROP_ID)).toBe(false);
  });

  it('creates the opposite correction when the change was already saved', () => {
    const opposite = applyCorrections(NO_CORRECTIONS, [transition()], BEFORE);

    expect(opposite.get(CROP_ID)).toMatchObject({
      base: { sownAt: CORRECTED_SOWING_DAY },
      changes: { sownAt: SAVED_SOWING_DAY }
    });
  });
});

describe('corrections of a confirmed sowing', () => {
  const GROUND = 'ground';
  const SEEDBED = 'seedbed';
  const BEDS = new Map([
    [GROUND, { bedType: 'in_ground' }],
    [SEEDBED, { bedType: 'seedbed' }]
  ] as const);
  const UNCONFIRMED = { sownHere: false };
  const CONFIRMED = { sownHere: true };
  const confirm = transition({ from: UNCONFIRMED, to: CONFIRMED });
  const unconfirm = transition({ from: CONFIRMED, to: UNCONFIRMED });

  function apply(
    crop: Partial<NewCrop>,
    change: CropCorrectionTransition,
    side: (typeof CORRECTION_SIDES)[keyof typeof CORRECTION_SIDES] = AFTER
  ) {
    const created = [buildNewCrop({ id: CROP_ID, bedId: GROUND, ...crop })];
    return applyCreatedCorrections(created, [change], side, BEDS)[0];
  }

  it('moves the starting status of a new crop with its origin', () => {
    expect(apply({ growthStatus: 'planted' }, confirm)).toMatchObject({
      growthStatus: 'seeded',
      sownHere: true
    });
    expect(
      apply({ growthStatus: 'seeded', ...CONFIRMED }, unconfirm)
    ).toMatchObject({ growthStatus: 'planted', sownHere: false });
  });

  it('keeps a new crop of a seedbed as seeded', () => {
    const crop = { bedId: SEEDBED, growthStatus: 'seeded', ...CONFIRMED };

    expect(apply(crop as Partial<NewCrop>, unconfirm).growthStatus).toBe(
      'seeded'
    );
  });

  it.each(['planted', 'seeded', 'growing'] as const)(
    'gives a new crop its %s status back when it is undone',
    (previousStatus) => {
      expect(
        apply(
          { growthStatus: 'seeded', ...CONFIRMED },
          { ...confirm, previousStatus },
          BEFORE
        )
      ).toMatchObject({ growthStatus: previousStatus, sownHere: false });
    }
  );

  it.each([
    ['confirmed', { growthStatus: 'growing' }, confirm],
    [
      'no longer confirmed',
      { growthStatus: 'planted', ...CONFIRMED },
      unconfirm
    ]
  ] as const)(
    'keeps the status chosen by hand of a crop that is %s',
    (_, crop, change) => {
      expect(apply(crop, change).growthStatus).toBe(crop.growthStatus);
    }
  );

  it.each([AFTER, BEFORE])(
    'does not touch the status when the %s side corrects other data',
    (side) => {
      const change = transition({ previousStatus: 'planted' });

      expect(apply({ growthStatus: 'growing' }, change, side)).toMatchObject({
        growthStatus: 'growing'
      });
    }
  );

  it('leaves nothing pending when the confirmation is taken back', () => {
    expect(corrected(confirm).get(CROP_ID)?.changes).toEqual(CONFIRMED);
    expect(corrected(confirm, unconfirm).size).toBe(0);
  });
});

describe('deriveEffectiveCorrections', () => {
  const derive = (
    corrections: CropCorrections,
    {
      removals = NO_REMOVALS,
      details = new Map(),
      server = plan()
    }: Partial<{
      removals: ReadonlyMap<string, CropRemoval>;
      details: ReturnType<typeof loaded>;
      server: ReturnType<typeof plan>;
    }> = {}
  ) =>
    deriveEffectiveCorrections(
      corrections,
      removals,
      details,
      server,
      SAVED_SOWING_DAY
    );

  it('trusts the correction while the crop data is not loaded', () => {
    expect(derive(corrected(transition())).get(CROP_ID)).toMatchObject({
      changes: { sownAt: CORRECTED_SOWING_DAY },
      version: 3
    });
  });

  it('hides the correction when the server no longer has the starting value', () => {
    expect(
      derive(corrected(transition()), { details: loaded(OTHER_DAY) }).size
    ).toBe(0);
  });

  it('ignores loaded data older than the plan', () => {
    const effective = derive(corrected(transition()), {
      details: loaded(OTHER_DAY, 2)
    });

    expect(effective.get(CROP_ID)?.version).toBe(3);
  });

  it('takes the version and the dates of newer data with the same value', () => {
    const details = new Map([
      [
        CROP_ID,
        buildCropDetails({
          sownAt: SAVED_SOWING_DAY,
          version: 5,
          boughtSeedling: { plantedAt: '2026-12-26' },
          lastTransplantAt: '2026-12-28'
        })
      ]
    ]);

    expect(
      derive(corrected(transition()), { details, server: plan(5) }).get(CROP_ID)
    ).toMatchObject({
      version: 5,
      dates: {
        sownAt: SAVED_SOWING_DAY,
        plantedAt: '2026-12-26',
        lastTransplantAt: '2026-12-28'
      }
    });
  });

  it.each<[string, CropRemoval, number]>([
    ['mistake', { reason: 'mistake' }, 0],
    ['harvested', { reason: 'harvested', endedAt: SAVED_SOWING_DAY }, 1],
    ['dead', { reason: 'dead', endedAt: SAVED_SOWING_DAY }, 1],
    [
      'thinned',
      { reason: CROP_END_REASONS.thinned, endedAt: SAVED_SOWING_DAY },
      1
    ],
    ['not_germinated', { reason: 'not_germinated' }, 1]
  ])('with a %s removal keeps %o as %i correction', (_, removal, size) => {
    const removals = new Map([[CROP_ID, removal]]);

    expect(derive(corrected(transition()), { removals }).size).toBe(size);
  });
});

describe('reconcileCorrections', () => {
  const reconcile = (
    details: ReturnType<typeof loaded>,
    server = plan(),
    removals = NO_REMOVALS
  ) =>
    reconcileCorrections(
      corrected(transition()),
      removals,
      details,
      server,
      SAVED_SOWING_DAY
    );

  it('keeps a correction whose starting value is intact', () => {
    const { kept, lost } = reconcile(loaded(SAVED_SOWING_DAY));

    expect(kept.has(CROP_ID)).toBe(true);
    expect(lost).toEqual([]);
  });

  it('loses a correction when the server has a third value', () => {
    const { kept, lost } = reconcile(loaded(OTHER_DAY));

    expect(kept.size).toBe(0);
    expect(lost).toEqual([{ cropName: 'Tomate', fields: ['sownAt'] }]);
  });

  it('drops a correction without losing it when the server has the new value', () => {
    const { kept, lost } = reconcile(loaded(CORRECTED_SOWING_DAY));

    expect(kept.size).toBe(0);
    expect(lost).toEqual([]);
  });

  it('loses the correction of a crop that left the plan', () => {
    const { kept, lost } = reconcile(new Map(), new Map());

    expect(kept.size).toBe(0);
    expect(lost).toEqual([{ cropName: 'Tomate', fields: ['sownAt'] }]);
  });

  it('waits for data as new as the plan', () => {
    const { kept, lost } = reconcile(loaded(OTHER_DAY, 2));

    expect(kept.size).toBe(1);
    expect(lost).toEqual([]);
  });

  it('keeps the correction hidden by a mistake removal until it is undone', () => {
    const removals = new Map<string, CropRemoval>([
      [CROP_ID, { reason: 'mistake' }]
    ]);

    const onPlan = reconcile(loaded(OTHER_DAY), plan(), removals);
    const gone = reconcile(new Map(), new Map(), removals);

    expect(onPlan.kept.size).toBe(1);
    expect(onPlan.lost).toEqual([]);
    expect(gone.kept.size).toBe(0);
    expect(gone.lost).toEqual([]);
  });

  it('returns the same map when nothing changes', () => {
    const corrections = corrected(transition());

    expect(
      reconcileCorrections(
        corrections,
        NO_REMOVALS,
        new Map(),
        plan(),
        SAVED_SOWING_DAY
      ).kept
    ).toBe(corrections);
  });
});

describe('withoutCorrections', () => {
  it('removes only the given crops', () => {
    const corrections = corrected(
      transition(),
      transition({ cropId: 'crop-2' })
    );

    const rest = withoutCorrections(corrections, [CROP_ID]);

    expect([...rest.keys()]).toEqual(['crop-2']);
    expect(withoutCorrections(rest, [CROP_ID])).toBe(rest);
  });
});
