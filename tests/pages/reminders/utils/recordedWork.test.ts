import { describe, expect, it } from 'vitest';

import {
  completionRequest,
  type CompletionFormInput
} from '../../../../src/pages/reminders/utils/completionForm';
import {
  recordedHarvest,
  recordedValues
} from '../../../../src/pages/reminders/utils/recordedWork';
import type { CropOption } from '../../../../src/shared/utils/gardenLookup';
import {
  buildBedHarvestEntry,
  buildCropSetHarvestEntry,
  buildFertilizationEntry,
  buildHarvestEntry,
  buildMulchingEntry,
  buildPruningEntry,
  buildSoilPreparationEntry,
  buildStakingEntry,
  buildTreatmentEntry,
  buildWateringEntry,
  buildWeedingEntry,
  LOG_BEAN_ID,
  LOG_CROP_ID,
  LOG_TOMATO_ID
} from '../../../fixtures/cultivationLog/buildCultivationLogEntry';
import { buildCropOption } from '../../../fixtures/reminders/buildCropOption';

const TODAY = '2026-12-20';
const NO_CROPS: ReadonlyMap<string, CropOption> = new Map();
const NOTES = 'Con la regadera';

function savedAgain(
  type: CompletionFormInput['type'],
  entries: Parameters<typeof recordedValues>[0]
) {
  const rows = recordedHarvest(entries, NO_CROPS);
  return completionRequest({
    type,
    values: recordedValues(entries, TODAY),
    rows,
    species: Object.keys(rows).map((plantId) => ({ plantId }))
  });
}

describe('what was recorded, back in the form', () => {
  it.each([
    buildWateringEntry({ notes: NOTES }),
    buildWateringEntry({ notes: NOTES, details: undefined }),
    buildFertilizationEntry({ notes: NOTES }),
    buildTreatmentEntry({ notes: NOTES }),
    buildPruningEntry({ notes: NOTES }),
    buildMulchingEntry({ notes: NOTES }),
    buildSoilPreparationEntry({ notes: NOTES })
  ])('saves the same $type when nothing is changed', (entry) => {
    const { type, date, notes, details } = entry;

    expect(savedAgain(type, [entry])).toEqual({
      type,
      date,
      notes,
      ...(details ? { details } : {})
    });
  });

  it.each([buildWeedingEntry(), buildStakingEntry()])(
    'saves a $type without details',
    (entry) => {
      const { type, date } = entry;

      expect(savedAgain(type, [entry])).toEqual({ type, date });
    }
  );

  it('keeps every species of a harvest, with and without weight', () => {
    expect(
      savedAgain('harvest', [
        buildBedHarvestEntry({ details: { yieldGrams: 1250 } }),
        buildCropSetHarvestEntry({ details: undefined })
      ])
    ).toEqual({
      type: 'harvest',
      date: '2026-12-09',
      harvests: [
        { plantId: LOG_BEAN_ID, yieldGrams: 1250 },
        { plantId: LOG_TOMATO_ID }
      ]
    });
  });

  it('finds the species of a plant that is still in the garden', () => {
    const crop = buildCropOption({ id: LOG_CROP_ID, plantId: LOG_TOMATO_ID });

    expect(
      recordedHarvest([buildHarvestEntry()], new Map([[crop.id, crop]]))
    ).toEqual({ [LOG_TOMATO_ID]: { isPicked: true, kilos: '0,8' } });
  });

  it('starts empty and today when its lines were deleted', () => {
    expect(savedAgain('watering', [])).toEqual({
      type: 'watering',
      date: TODAY
    });
  });
});
