import { describe, expect, it } from 'vitest';

import { CROP_DETAILS_STATUSES } from '../../../../../src/components/beds/layout/CropDetailsCard/cropDetailsTypes';
import {
  plantingCandidates,
  plantingRange,
  withoutLoggedPlantings
} from '../../../../../src/pages/locations/LocationLayoutPage/hooks/plantingsToConfirm';
import { buildSeedlingPlantingEntry } from '../../../../fixtures/cultivationLog/buildCultivationLogEntry';
import {
  buildSavedSeedling,
  buildSelectedCropDetails
} from '../../../../fixtures/plantInstances/buildSelectedSeedlings';

const TODAY = '2026-05-10';
const TOMORROW = '2026-05-11';

function candidateIds(
  ...[crops, overrides]: Parameters<typeof buildSelectedCropDetails>
): readonly string[] {
  return plantingCandidates(
    buildSelectedCropDetails(crops, overrides),
    TODAY
  ).map(({ id }) => id);
}

describe('plantingCandidates', () => {
  it('takes a saved seedling planted today with its saved day and version', () => {
    const seedling = buildSavedSeedling({
      id: 'crop-1',
      plantedAt: TODAY,
      saved: { version: 4 }
    });

    expect(
      plantingCandidates(buildSelectedCropDetails([seedling]), TODAY)
    ).toEqual([{ id: 'crop-1', bedId: 'bed-a', version: 4, plantedAt: TODAY }]);
  });

  it('reads the saved day and not the one being corrected', () => {
    const seedling = buildSavedSeedling({ id: 'crop-1', plantedAt: TODAY });
    const corrected = {
      ...seedling,
      details: { ...seedling.details, boughtSeedling: null }
    };

    expect(candidateIds([corrected])).toEqual(['crop-1']);
  });

  it.each([
    [
      'a seedling planned for tomorrow',
      buildSavedSeedling({ id: 'crop-1', plantedAt: TOMORROW })
    ],
    [
      'a received crop',
      buildSavedSeedling({
        id: 'crop-1',
        saved: { arrival: { arrivedAt: '2026-05-01' } }
      })
    ],
    [
      'a new crop that is not saved',
      { ...buildSavedSeedling({ id: 'crop-1' }), saved: undefined }
    ],
    [
      'a crop grown from seed',
      buildSavedSeedling({
        id: 'crop-1',
        saved: { boughtSeedling: null, sownHere: true }
      })
    ]
  ])('leaves out %s', (_label, excluded) => {
    const seedling = buildSavedSeedling({ id: 'crop-2' });

    expect(candidateIds([excluded, seedling])).toEqual(['crop-2']);
  });

  it('gives none while the data of a selected crop is missing', () => {
    expect(
      candidateIds([buildSavedSeedling({ id: 'crop-1' })], {
        cropIds: new Set(['crop-1', 'crop-2'])
      })
    ).toEqual([]);
  });

  it.each([CROP_DETAILS_STATUSES.loading, CROP_DETAILS_STATUSES.error])(
    'gives none with the details in status %s',
    (status) => {
      expect(
        candidateIds([buildSavedSeedling({ id: 'crop-1' })], { status })
      ).toEqual([]);
    }
  );
});

describe('plantingRange', () => {
  it('goes from the first to the last day', () => {
    const candidates = plantingCandidates(
      buildSelectedCropDetails([
        buildSavedSeedling({ id: 'crop-1', plantedAt: '2026-05-04' }),
        buildSavedSeedling({ id: 'crop-2', plantedAt: '2026-05-09' }),
        buildSavedSeedling({ id: 'crop-3', plantedAt: '2026-04-28' })
      ]),
      TODAY
    );

    expect(plantingRange(candidates)).toEqual({
      from: '2026-04-28',
      to: '2026-05-09'
    });
  });

  it('has no range without candidates', () => {
    expect(plantingRange([])).toBeNull();
  });
});

describe('withoutLoggedPlantings', () => {
  const candidates = plantingCandidates(
    buildSelectedCropDetails([
      buildSavedSeedling({ id: 'crop-1' }),
      buildSavedSeedling({ id: 'crop-2' })
    ]),
    TODAY
  );

  it('removes the seedlings that an entry already holds', () => {
    const entry = buildSeedlingPlantingEntry({
      plantInstanceIds: ['crop-1', 'crop-9']
    });

    expect(
      withoutLoggedPlantings(candidates, [entry]).map(({ id }) => id)
    ).toEqual(['crop-2']);
  });

  it('keeps every candidate when the entries are unknown', () => {
    expect(withoutLoggedPlantings(candidates, undefined)).toEqual(candidates);
  });
});
