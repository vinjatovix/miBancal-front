import { describe, expect, it } from 'vitest';

import { reconcileCorrections } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/correctionReconciliation';
import type { CorrectedValues } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/layoutPlantingDraftCorrections';
import { fieldsRefusedOnReceived } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/seedlingAndLotCorrection';
import {
  buildCropCorrection,
  CORRECTED_SOWING_DAY,
  SAVED_SOWING_DAY
} from '../../../../fixtures/plantInstances/buildCropCorrection';
import { buildCropDetails } from '../../../../fixtures/plantInstances/buildCropDetails';
import { buildCropPlacementItem } from '../../../../fixtures/plantInstances/buildPlantInstance';

const CROP_ID = 'crop-1';
const OTHER_DAY = '2026-12-10';
const TODAY = '2026-12-26';
const FUTURE_DAY = '2027-03-03';
const SEEDLING = { plantedAt: '2026-12-26' };
const PLAN = new Map([[CROP_ID, buildCropPlacementItem({ id: CROP_ID })]]);

function reconcile(
  base: CorrectedValues,
  changes: CorrectedValues,
  server: CorrectedValues
) {
  const { kept, lost } = reconcileCorrections(
    new Map([[CROP_ID, buildCropCorrection({ base, changes })]]),
    new Map(),
    new Map([
      [CROP_ID, buildCropDetails({ sownAt: SAVED_SOWING_DAY, ...server })]
    ]),
    PLAN,
    TODAY
  );
  return {
    kept: kept.get(CROP_ID)?.changes,
    lost: lost.flatMap(({ fields }) => fields)
  };
}

describe('origin of a crop that changed elsewhere', () => {
  it('loses the whole change from seed to seedling when the lot changed', () => {
    expect(
      reconcile(
        { boughtSeedling: null, sownHere: true, seedLotId: 'lot-1' },
        { boughtSeedling: SEEDLING, sownHere: false, seedLotId: null },
        { sownHere: true, seedLotId: 'lot-2' }
      )
    ).toEqual({
      kept: undefined,
      lost: ['boughtSeedling', 'sownHere', 'seedLotId']
    });
  });

  it('loses a confirmed sowing when the crop became a seedling', () => {
    expect(
      reconcile(
        { sownHere: false },
        { sownHere: true },
        { boughtSeedling: SEEDLING }
      )
    ).toEqual({ kept: undefined, lost: ['sownHere'] });
  });

  it('keeps a confirmed sowing that also removes the seedling', () => {
    const changes = { boughtSeedling: null, sownHere: true };

    expect(
      reconcile({ boughtSeedling: SEEDLING, sownHere: false }, changes, {
        boughtSeedling: SEEDLING
      })
    ).toEqual({ kept: changes, lost: [] });
  });

  it('loses the removed confirmation together with the sowing day', () => {
    expect(
      reconcile(
        { sownAt: SAVED_SOWING_DAY, sownHere: true },
        { sownAt: CORRECTED_SOWING_DAY, sownHere: false },
        { sownAt: OTHER_DAY, sownHere: true }
      )
    ).toEqual({ kept: undefined, lost: ['sownAt', 'sownHere'] });
  });

  it('keeps the confirmed sowing when only the sowing day is lost', () => {
    expect(
      reconcile(
        { sownAt: SAVED_SOWING_DAY, sownHere: false },
        { sownAt: CORRECTED_SOWING_DAY, sownHere: true },
        { sownAt: OTHER_DAY }
      )
    ).toEqual({ kept: { sownHere: true }, lost: ['sownAt'] });
  });

  it('keeps the whole seedling when only the sowing day is lost', () => {
    const seedling = { boughtSeedling: SEEDLING, sownHere: false };

    expect(
      reconcile(
        { sownAt: SAVED_SOWING_DAY, boughtSeedling: null, sownHere: true },
        { sownAt: CORRECTED_SOWING_DAY, ...seedling },
        { sownAt: OTHER_DAY, sownHere: true }
      )
    ).toEqual({ kept: seedling, lost: ['sownAt'] });
  });

  it('forgets without notice a confirmation already removed elsewhere', () => {
    expect(
      reconcile(
        { sownAt: SAVED_SOWING_DAY, sownHere: true },
        { sownAt: CORRECTED_SOWING_DAY, sownHere: false },
        { sownAt: OTHER_DAY, sownHere: false }
      )
    ).toEqual({ kept: undefined, lost: ['sownAt'] });
  });
});

describe('a confirmed sowing with a day still to come', () => {
  const SAVED = { sownAt: SAVED_SOWING_DAY, sownHere: false };

  it('loses the future day when the sowing is confirmed elsewhere', () => {
    expect(
      reconcile(SAVED, { sownAt: FUTURE_DAY }, { sownHere: true })
    ).toEqual({ kept: undefined, lost: ['sownAt'] });
  });

  it.each([SAVED_SOWING_DAY, TODAY, FUTURE_DAY])(
    'keeps the day %s only if it admits the sowing confirmed elsewhere',
    (sownAt) => {
      const isAdmitted = sownAt !== FUTURE_DAY;
      const base = { sownAt: CORRECTED_SOWING_DAY };

      expect(reconcile(base, { sownAt }, { ...base, sownHere: true })).toEqual({
        kept: isAdmitted ? { sownAt } : undefined,
        lost: isAdmitted ? [] : ['sownAt']
      });
    }
  );

  it('keeps the future day that also removes the confirmation', () => {
    const changes = { sownAt: FUTURE_DAY, sownHere: false };

    expect(
      reconcile({ ...SAVED, sownHere: true }, changes, { sownHere: true })
    ).toEqual({ kept: changes, lost: [] });
  });

  it('loses the future day together with the seedling that allowed it', () => {
    expect(
      reconcile(
        { ...SAVED, sownHere: true, boughtSeedling: null, seedLotId: 'lot-1' },
        {
          sownAt: FUTURE_DAY,
          sownHere: false,
          boughtSeedling: { plantedAt: FUTURE_DAY },
          seedLotId: null
        },
        { sownHere: true, seedLotId: 'lot-2' }
      )
    ).toEqual({
      kept: undefined,
      lost: ['sownAt', 'sownHere', 'boughtSeedling', 'seedLotId']
    });
  });

  it('loses the unsaved seed when the day moves to the future elsewhere', () => {
    expect(
      reconcile(
        { sownHere: false, seedLotId: null },
        { sownHere: true, seedLotId: 'lot-1' },
        { sownAt: FUTURE_DAY }
      )
    ).toEqual({ kept: { seedLotId: 'lot-1' }, lost: ['sownHere'] });
  });

  it('keeps the saved seedling when the seed that replaces it is lost', () => {
    expect(
      reconcile(
        { sownHere: false, boughtSeedling: SEEDLING },
        { sownHere: true, boughtSeedling: null },
        { sownAt: FUTURE_DAY, boughtSeedling: SEEDLING }
      )
    ).toEqual({ kept: undefined, lost: ['sownHere', 'boughtSeedling'] });
  });

  it('loses the seed and the past day that allowed it', () => {
    expect(
      reconcile(
        SAVED,
        { sownAt: CORRECTED_SOWING_DAY, sownHere: true },
        { sownAt: FUTURE_DAY }
      )
    ).toEqual({ kept: undefined, lost: ['sownAt', 'sownHere'] });
  });
});

describe('fieldsRefusedOnReceived', () => {
  const received = (sownHere: boolean) =>
    buildCropDetails({ sownHere, arrival: { arrivedAt: OTHER_DAY } });

  it('refuses to confirm the sowing of a received crop', () => {
    expect(
      fieldsRefusedOnReceived(received(false), { sownHere: true }, TODAY)
    ).toEqual(['sownHere']);
  });

  it('does not refuse to remove the confirmation', () => {
    expect(
      fieldsRefusedOnReceived(received(true), { sownHere: false }, TODAY)
    ).toEqual([]);
  });
});
