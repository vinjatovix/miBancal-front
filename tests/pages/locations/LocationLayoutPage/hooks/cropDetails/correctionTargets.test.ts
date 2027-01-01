import { describe, expect, it } from 'vitest';

import {
  correctionTargets,
  cropToCorrect
} from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/cropDetails/correctionTargets';
import type { DetailedCrop } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/cropDetails/cropDetailsOf';
import type { TouchedFields } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/cropDetails/touchedFields';
import { CROP_ORIGINS } from '../../../../../../src/shared/utils/cropOrigin';
import type { CropPlacementItem } from '../../../../../../src/types/PlantInstance/plantPlacementTypes';
import { buildCropDetails } from '../../../../../fixtures/plantInstances/buildCropDetails';
import {
  buildCropPlacementItem,
  buildNewCrop
} from '../../../../../fixtures/plantInstances/buildPlantInstance';
import {
  DAY,
  FROM_LUNA,
  FROM_SOL,
  PLANTED,
  savedCrop,
  SOWN
} from '../../../../../test-utils/seedlingForm';

const TODAY = '2026-12-25';
const TOMORROW = '2026-12-26';
const CONFIRMED = { sownHere: true };
const SEED: TouchedFields = { origin: { origin: CROP_ORIGINS.seed } };

function targetsOf(
  crops: readonly DetailedCrop[],
  touched: TouchedFields,
  cropsAtFirstTouch = crops
) {
  const { origin, ...typed } = touched;
  const firstTouch = {
    ...Object.fromEntries(
      Object.keys(typed).map((field) => [field, cropsAtFirstTouch])
    ),
    ...(origin && {
      sownHere: cropsAtFirstTouch,
      boughtSeedling: cropsAtFirstTouch
    })
  };
  return correctionTargets(crops, touched, firstTouch, TODAY).map(
    ({ changes, lostFields }) => ({ changes, lostFields })
  );
}

function confirmed(crop: CropPlacementItem) {
  return cropToCorrect({
    crop: { crop, details: buildCropDetails() },
    changes: { sownHere: true },
    lostFields: []
  });
}

describe('cropToCorrect', () => {
  it('remembers the status that a new crop has now', () => {
    const correction = confirmed(buildNewCrop({ growthStatus: 'seeded' }));

    expect(correction.previousStatus).toBe('seeded');
    expect(correction.values.sownHere).toBe(false);
  });

  it('does not remember the status of a saved crop', () => {
    const correction = confirmed(
      buildCropPlacementItem({ growthStatus: 'seeded' })
    );

    expect(correction).not.toHaveProperty('previousStatus');
  });
});

describe('correctionTargets with the origin', () => {
  it('confirms the sowing of every crop when the seed is chosen', () => {
    const crops = ['a', 'b', 'c'].map((id) => savedCrop(id));

    expect(targetsOf(crops, SEED)).toEqual(
      crops.map(() => ({ changes: CONFIRMED, lostFields: [] }))
    );
  });

  it('removes the seedling when the seed is chosen', () => {
    expect(targetsOf([savedCrop('a', PLANTED)], SEED)).toEqual([
      { changes: { sownHere: true, boughtSeedling: null }, lostFields: [] }
    ]);
  });

  it('removes the confirmation when the seedling is chosen', () => {
    const edit = { origin: CROP_ORIGINS.boughtSeedling, plantedAt: DAY };

    expect(targetsOf([savedCrop('a', CONFIRMED)], { origin: edit })).toEqual([
      { changes: { sownHere: false, ...PLANTED }, lostFields: [] }
    ]);
  });

  it('removes the confirmation with a future day', () => {
    expect(
      targetsOf([savedCrop('a', CONFIRMED), savedCrop('b')], {
        sownAt: TOMORROW
      })
    ).toEqual([
      { changes: { sownAt: TOMORROW, sownHere: false }, lostFields: [] },
      { changes: { sownAt: TOMORROW }, lostFields: [] }
    ]);
  });

  it('keeps the origins of a mixed selection when none is chosen', () => {
    expect(
      targetsOf([savedCrop('a', CONFIRMED), savedCrop('b', PLANTED)], {
        notes: 'Con tutor'
      })
    ).toEqual([
      { changes: { notes: 'Con tutor' }, lostFields: [] },
      { changes: { notes: 'Con tutor' }, lostFields: [] }
    ]);
  });

  it('corrects only the day after a future day was applied', () => {
    const crop = savedCrop('a', CONFIRMED, {
      sownAt: TOMORROW,
      sownHere: false
    });

    expect(targetsOf([crop], { sownAt: SOWN })).toEqual([
      { changes: { sownAt: SOWN }, lostFields: [] }
    ]);
  });

  it('loses the whole seedling when the confirmed crop was received', () => {
    const crop = savedCrop('a', {
      ...CONFIRMED,
      arrival: { arrivedAt: TODAY }
    });
    const edit = { origin: CROP_ORIGINS.boughtSeedling, plantedAt: DAY };

    expect(targetsOf([crop], { origin: edit })).toEqual([
      { changes: {}, lostFields: ['sownHere', 'boughtSeedling'] }
    ]);
  });

  it('loses the seedling when another person changed its nursery meanwhile', () => {
    const edit = { nursery: 'Vivero Estrella' };

    expect(
      targetsOf([savedCrop('a', FROM_LUNA)], { origin: edit }, [
        savedCrop('a', FROM_SOL)
      ])
    ).toEqual([{ changes: {}, lostFields: ['boughtSeedling'] }]);
  });
});
