import { describe, expect, it } from 'vitest';

import {
  changeBedFilter,
  countLogFilters,
  toCultivationLogListRequest
} from '../../../../src/pages/cultivationLog/utils/cultivationLogFilters';
import {
  LOG_BED_ID,
  LOG_CROP_ID,
  LOG_OTHER_BED_ID
} from '../../../fixtures/cultivationLog/buildCultivationLogEntry';

describe('toCultivationLogListRequest', () => {
  it('passes the filters and the cursor to the request', () => {
    expect(
      toCultivationLogListRequest(
        { type: 'watering', bedId: LOG_BED_ID },
        'cursor-2'
      )
    ).toEqual({ type: 'watering', bedId: LOG_BED_ID, cursor: 'cursor-2' });
  });

  it('carries permission to the request', () => {
    expect(
      toCultivationLogListRequest(
        { type: 'watering', permission: 'editor' },
        'cursor-1'
      )
    ).toEqual({
      type: 'watering',
      permission: 'editor',
      cursor: 'cursor-1'
    });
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
  it('counts the active filters of the panel', () => {
    expect(countLogFilters({})).toBe(0);
    expect(
      countLogFilters({ type: 'harvest', plantInstanceId: LOG_CROP_ID })
    ).toBe(2);
  });

  it('never counts the bed', () => {
    const filters = { type: 'harvest', bedId: LOG_BED_ID } as const;

    expect(countLogFilters(filters)).toBe(1);
  });

  it('never counts permission', () => {
    const filters = { type: 'harvest', permission: 'editor' } as const;

    expect(countLogFilters(filters)).toBe(1);
  });
});
