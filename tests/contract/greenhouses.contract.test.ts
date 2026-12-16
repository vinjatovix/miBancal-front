import { describe, expect, it } from 'vitest';

import {
  buildCreateGreenhouseRequest,
  buildGreenhouse,
  buildGreenhouseSummary,
  GREENHOUSE_ID
} from '../fixtures/locations/buildGreenhouse';
import { validateSchema } from './openApiContract';

const BED_ID = '22222222-2222-4222-8222-222222222221';
const OTHER_GREENHOUSE_ID = '66666666-6666-4666-8666-666666666662';

function toJson(value: unknown): Record<string, unknown> {
  return JSON.parse(JSON.stringify(value)) as Record<string, unknown>;
}

describe('greenhouse fixtures conform to the contract', () => {
  it('accepts the summary as a GreenhouseSummary', () => {
    expect(
      validateSchema('GreenhouseSummary', toJson(buildGreenhouseSummary()))
    ).toEqual([]);
  });

  it('accepts an unplaced summary', () => {
    const summary = buildGreenhouseSummary({ position: null });

    expect(validateSchema('GreenhouseSummary', toJson(summary))).toEqual([]);
  });

  it('accepts the write response as a Greenhouse', () => {
    expect(validateSchema('Greenhouse', toJson(buildGreenhouse()))).toEqual([]);
  });

  it('accepts the create request as a CreateGreenhouse', () => {
    expect(
      validateSchema('CreateGreenhouse', toJson(buildCreateGreenhouseRequest()))
    ).toEqual([]);
  });

  it('accepts an UpdateGreenhouse with only the name', () => {
    expect(
      validateSchema('UpdateGreenhouse', { name: 'Invernadero sur' })
    ).toEqual([]);
  });
});

describe('greenhouse conflicts conform to the contract', () => {
  it.each([
    ['greenhouseOverlap', { greenhouseId: OTHER_GREENHOUSE_ID }],
    ['structureBoundary', { greenhouseId: GREENHOUSE_ID, bedId: BED_ID }]
  ])('accepts a %s GreenhouseConflictError', (conflictType, ids) => {
    const body = { message: 'Conflict', errors: { conflictType, ...ids } };

    expect(validateSchema('GreenhouseConflictError', body)).toEqual([]);
  });

  it('accepts a GreenhouseCreateConflictError without conflictType', () => {
    const body = {
      message: 'Conflict',
      errors: { greenhouseId: GREENHOUSE_ID }
    };

    expect(validateSchema('GreenhouseCreateConflictError', body)).toEqual([]);
  });
});
