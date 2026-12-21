import { describe, expect, it } from 'vitest';

import {
  changeBedFilter,
  countLogFilters,
  readLogFilters,
  toCultivationLogListRequest,
  writeLogFilters
} from '../../../../src/pages/cultivationLog/utils/cultivationLogFilters';
import {
  LOG_BED_ID,
  LOG_CROP_ID,
  LOG_DELETED_BED_ID,
  LOG_OTHER_BED_ID
} from '../../../fixtures/cultivationLog/buildCultivationLogEntry';

function paramsOf(search: string): URLSearchParams {
  return new URLSearchParams(search);
}

describe('readLogFilters', () => {
  it('reads the type, the bed and the crop', () => {
    expect(
      readLogFilters(
        paramsOf(`type=harvest&bed=${LOG_BED_ID}&crop=${LOG_CROP_ID}`)
      )
    ).toEqual({
      filters: {
        type: 'harvest',
        bedId: LOG_BED_ID,
        plantInstanceId: LOG_CROP_ID
      },
      isClean: true
    });
  });

  it('drops an unknown type and a malformed id', () => {
    expect(readLogFilters(paramsOf('type=xxx&bed=123&crop=abc'))).toEqual({
      filters: {},
      isClean: false
    });
  });

  it('keeps the id of a deleted bed', () => {
    expect(
      readLogFilters(paramsOf(`bed=${LOG_DELETED_BED_ID}`)).filters
    ).toEqual({ bedId: LOG_DELETED_BED_ID });
  });

  it('cleans parameters it does not know', () => {
    expect(readLogFilters(paramsOf('page=2')).isClean).toBe(false);
  });
});

describe('writeLogFilters', () => {
  it('writes only the active filters', () => {
    expect(
      writeLogFilters({ type: 'transplant', bedId: LOG_BED_ID }).toString()
    ).toBe(`type=transplant&bed=${LOG_BED_ID}`);
    expect(writeLogFilters({}).toString()).toBe('');
  });
});

describe('toCultivationLogListRequest', () => {
  it('passes the filters and the cursor to the request', () => {
    expect(
      toCultivationLogListRequest(
        { type: 'watering', bedId: LOG_BED_ID },
        'cursor-2'
      )
    ).toEqual({ type: 'watering', bedId: LOG_BED_ID, cursor: 'cursor-2' });
  });
});

describe('changeBedFilter', () => {
  const bedOfCrop = (cropId: string) =>
    cropId === LOG_CROP_ID ? LOG_BED_ID : undefined;

  it('empties the crop that is not in the new bed', () => {
    expect(
      changeBedFilter(
        { plantInstanceId: LOG_CROP_ID },
        LOG_OTHER_BED_ID,
        bedOfCrop
      )
    ).toEqual({ bedId: LOG_OTHER_BED_ID, plantInstanceId: undefined });
  });

  it('keeps the crop of the chosen bed and with every bed', () => {
    expect(
      changeBedFilter({ plantInstanceId: LOG_CROP_ID }, LOG_BED_ID, bedOfCrop)
    ).toEqual({ bedId: LOG_BED_ID, plantInstanceId: LOG_CROP_ID });
    expect(
      changeBedFilter(
        { bedId: LOG_OTHER_BED_ID, plantInstanceId: LOG_CROP_ID },
        undefined,
        bedOfCrop
      )
    ).toEqual({ bedId: undefined, plantInstanceId: LOG_CROP_ID });
  });
});

describe('countLogFilters', () => {
  it('counts the active filters', () => {
    expect(countLogFilters({})).toBe(0);
    expect(countLogFilters({ type: 'harvest', bedId: LOG_BED_ID })).toBe(2);
  });
});
