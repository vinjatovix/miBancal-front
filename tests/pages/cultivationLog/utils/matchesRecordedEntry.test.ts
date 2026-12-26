import { describe, expect, it } from 'vitest';

import { matchesRecordedEntry } from '../../../../src/pages/cultivationLog/utils/matchesRecordedEntry';
import type { CultivationLogEntry } from '../../../../src/types/CultivationLog/CultivationLogEntry';
import type { RecordCultivationLogEntryRequest } from '../../../../src/types/CultivationLog/CultivationLogRequest';
import {
  buildFertilizationEntry,
  buildHarvestEntry,
  buildPruningEntry,
  buildWateringEntry,
  LOG_BEAN_ID,
  LOG_BED_ID,
  LOG_OTHER_BED_ID,
  LOG_RETIRED_CROP_ID,
  logEntryId
} from '../../../fixtures/cultivationLog/buildCultivationLogEntry';
import {
  buildFertilizationRequest,
  buildHarvestRequest,
  buildPruningRequest
} from '../../../fixtures/cultivationLog/buildCultivationLogRequest';

const cropHarvest = buildHarvestRequest('instance');
const recordedCropHarvest = buildHarvestEntry();
const bedPruning = buildPruningRequest('bed');
const recordedBedPruning = buildPruningEntry({
  scope: 'bed',
  plantInstanceId: undefined,
  plantId: LOG_BEAN_ID,
  details: { kind: 'formation', intensity: 'high' }
});

describe('matchesRecordedEntry', () => {
  it('matches the entry recorded with the same data', () => {
    expect(matchesRecordedEntry(cropHarvest, recordedCropHarvest)).toBe(true);
    expect(matchesRecordedEntry(bedPruning, recordedBedPruning)).toBe(true);
  });

  it.each<[string, CultivationLogEntry]>([
    ['type', buildPruningEntry({ details: undefined })],
    ['scope', { ...recordedCropHarvest, scope: 'bed' }],
    ['date', { ...recordedCropHarvest, date: '2026-12-08' }],
    [
      'plantInstanceId',
      { ...recordedCropHarvest, plantInstanceId: LOG_RETIRED_CROP_ID }
    ],
    ['plantId', { ...recordedCropHarvest, plantId: LOG_BEAN_ID }],
    ['notes', { ...recordedCropHarvest, notes: 'Primeras judías' }],
    ['details', { ...recordedCropHarvest, details: { yieldGrams: 801 } }],
    ['missing details', { ...recordedCropHarvest, details: undefined }]
  ])('tells a different %s', (_field, entry) => {
    expect(matchesRecordedEntry(cropHarvest, entry)).toBe(false);
  });

  it('counts the bed only when the work was for the whole bed', () => {
    expect(
      matchesRecordedEntry(cropHarvest, {
        ...recordedCropHarvest,
        bedId: LOG_OTHER_BED_ID
      })
    ).toBe(true);
    expect(
      matchesRecordedEntry(bedPruning, {
        ...recordedBedPruning,
        bedId: LOG_OTHER_BED_ID
      })
    ).toBe(false);
  });

  it('ignores when the entry was recorded', () => {
    expect(
      matchesRecordedEntry(cropHarvest, {
        ...recordedCropHarvest,
        recordedAt: '2026-12-10T08:00:00.000Z'
      })
    ).toBe(true);
  });

  it('ignores the order of the keys of the details', () => {
    const request = buildFertilizationRequest('bed');
    const entry = buildFertilizationEntry({
      details: {
        concentration: { unit: 'ml/l', value: 50 },
        amount: { unit: 'l', value: 2 },
        method: 'soil',
        product: { gardenInputSlug: 'purin-ortiga' }
      }
    });

    expect(matchesRecordedEntry(request, entry)).toBe(true);
  });

  it('reads empty details and empty notes as missing', () => {
    const request: RecordCultivationLogEntryRequest = {
      id: logEntryId(1),
      date: '2026-12-09',
      scope: 'bed',
      bedId: LOG_BED_ID,
      type: 'watering'
    };

    expect(
      matchesRecordedEntry(
        request,
        buildWateringEntry({ details: {}, notes: '' })
      )
    ).toBe(true);
  });
});
