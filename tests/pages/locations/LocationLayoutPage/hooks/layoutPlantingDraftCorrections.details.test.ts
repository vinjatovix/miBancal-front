import { describe, expect, it } from 'vitest';

import {
  applyCorrections,
  applyCreatedCorrections,
  CORRECTION_SIDES,
  replaceCorrectedSeedLot,
  type CorrectedValues
} from '../../../../../src/pages/locations/LocationLayoutPage/hooks/layoutPlantingDraftCorrections';
import {
  deriveEffectiveCorrections,
  reconcileCorrections
} from '../../../../../src/pages/locations/LocationLayoutPage/hooks/correctionReconciliation';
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
const { from: BEFORE, to: AFTER } = CORRECTION_SIDES;
const SAVED: CorrectedValues = {
  seedLotId: 'lot-1',
  variety: 'Raf',
  notes: null
};
const CHANGED: CorrectedValues = {
  seedLotId: null,
  variety: 'Rosa de Barbastro',
  notes: 'Junto al muro'
};
const CORRECTED = applyCorrections(
  new Map(),
  [buildCorrectionTransition({ from: SAVED, to: CHANGED })],
  AFTER
);
const PLAN = new Map([[CROP_ID, buildCropPlacementItem({ id: CROP_ID })]]);

function loaded(values: CorrectedValues) {
  return new Map([[CROP_ID, buildCropDetails(values)]]);
}

describe('corrections of the seed lot, the variety and the notes', () => {
  it('keeps null as the erased value', () => {
    expect(CORRECTED.get(CROP_ID)).toMatchObject({
      base: SAVED,
      changes: CHANGED
    });
  });

  it('forgets only the field that goes back to its starting value', () => {
    const again = applyCorrections(
      CORRECTED,
      [
        buildCorrectionTransition({
          from: { notes: CHANGED.notes },
          to: { notes: null }
        })
      ],
      AFTER
    );

    expect(again.get(CROP_ID)?.changes).toEqual({
      seedLotId: null,
      variety: 'Rosa de Barbastro'
    });
  });

  it('disappears when every field is reverted', () => {
    const reverted = applyCorrections(
      CORRECTED,
      [buildCorrectionTransition({ from: SAVED, to: CHANGED })],
      BEFORE
    );

    expect(reverted.size).toBe(0);
  });

  it('is effective only in the fields that the server has not changed', () => {
    const effective = deriveEffectiveCorrections(
      CORRECTED,
      new Map(),
      loaded({ ...SAVED, variety: 'Otra' }),
      PLAN,
      '2026-12-25'
    );

    expect(effective.get(CROP_ID)?.changes).toEqual({
      seedLotId: null,
      notes: 'Junto al muro'
    });
  });

  it('loses the field that has another value and keeps the rest', () => {
    const { kept, lost } = reconcileCorrections(
      CORRECTED,
      new Map(),
      loaded({ ...SAVED, notes: 'Otra nota' }),
      PLAN,
      '2026-12-25'
    );

    expect(lost).toEqual([{ cropName: 'Tomate', fields: ['notes'] }]);
    expect(kept.get(CROP_ID)?.changes).toEqual({
      seedLotId: null,
      variety: 'Rosa de Barbastro'
    });
  });
});

describe('applyCreatedCorrections with the seed lot and the texts', () => {
  const crop = buildNewCrop({
    id: CROP_ID,
    seedLotId: 'lot-1',
    variety: 'Raf'
  });

  it('writes the texts and removes the erased lot', () => {
    const [corrected] = applyCreatedCorrections(
      [crop],
      [buildCorrectionTransition({ from: SAVED, to: CHANGED })],
      AFTER
    );

    expect(corrected).toEqual({
      ...crop,
      seedLotId: undefined,
      variety: 'Rosa de Barbastro',
      notes: 'Junto al muro'
    });
  });

  it('does not touch the fields that are not corrected', () => {
    const [corrected] = applyCreatedCorrections(
      [crop],
      [
        buildCorrectionTransition({
          from: { variety: 'Raf' },
          to: { variety: null }
        })
      ],
      AFTER
    );

    expect(corrected.variety).toBeUndefined();
    expect(corrected.seedLotId).toBe('lot-1');
    expect(corrected.sownAt).toBe(crop.sownAt);
  });
});

describe('replaceCorrectedSeedLot', () => {
  const corrections = new Map([
    [
      'with-texts',
      buildCropCorrection({
        base: { seedLotId: null, variety: null },
        changes: { seedLotId: 'rejected', variety: 'Raf' }
      })
    ],
    [
      'only-lot',
      buildCropCorrection({
        base: { seedLotId: null },
        changes: { seedLotId: 'rejected' }
      })
    ],
    [
      'other-lot',
      buildCropCorrection({
        base: { seedLotId: 'rejected' },
        changes: { seedLotId: 'lot-2' }
      })
    ]
  ]);

  it('puts the new lot only where the rejected one was chosen', () => {
    const replaced = replaceCorrectedSeedLot(corrections, 'rejected', 'lot-3');

    expect(replaced.get('with-texts')?.changes).toEqual({
      seedLotId: 'lot-3',
      variety: 'Raf'
    });
    expect(replaced.get('only-lot')?.changes).toEqual({ seedLotId: 'lot-3' });
    expect(replaced.get('other-lot')).toBe(corrections.get('other-lot'));
  });

  it('stops counting the lot when it goes back to the saved one', () => {
    const replaced = replaceCorrectedSeedLot(corrections, 'rejected', null);

    const effective = deriveEffectiveCorrections(
      replaced,
      new Map(),
      new Map(),
      new Map(),
      '2026-12-25'
    );

    expect(effective.get('with-texts')?.changes).toEqual({ variety: 'Raf' });
    expect(effective.has('only-lot')).toBe(false);
  });

  it('can undo the rejected lot after going back to the saved one', () => {
    const [toSecond, toRejected] = [
      { from: { seedLotId: 'lot-1' }, to: { seedLotId: 'lot-2' } },
      { from: { seedLotId: 'lot-2' }, to: { seedLotId: 'rejected' } }
    ].map((step) => [buildCorrectionTransition(step)]);
    const corrected = applyCorrections(
      applyCorrections(new Map(), toSecond, AFTER),
      toRejected,
      AFTER
    );
    const replaced = replaceCorrectedSeedLot(corrected, 'rejected', 'lot-1');

    const undone = applyCorrections(replaced, toRejected, BEFORE);

    expect(undone.get(CROP_ID)).toMatchObject({
      base: { seedLotId: 'lot-1' },
      changes: { seedLotId: 'lot-2' }
    });
    expect(applyCorrections(undone, toSecond, BEFORE).size).toBe(0);
  });

  it('does not report as lost a lot that went back to the saved one', () => {
    const correction = buildCropCorrection({
      base: { seedLotId: 'lot-1' },
      changes: { seedLotId: 'rejected' }
    });
    const replaced = replaceCorrectedSeedLot(
      new Map([[CROP_ID, correction]]),
      'rejected',
      'lot-1'
    );

    const { kept, lost } = reconcileCorrections(
      replaced,
      new Map(),
      loaded({ seedLotId: 'lot-3' }),
      PLAN,
      '2026-12-25'
    );

    expect(kept.size).toBe(0);
    expect(lost).toEqual([]);
  });

  it('gives the same corrections back when none has the lot', () => {
    expect(replaceCorrectedSeedLot(corrections, 'unknown', null)).toBe(
      corrections
    );
  });
});
