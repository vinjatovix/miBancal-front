import { describe, expect, it } from 'vitest';

import { isCropInBedOnDate } from '../../../../src/pages/cultivationLog/utils/cropDateFilter';

describe('cropDateFilter', () => {
  it('returns true when crop was sown before or on the date and has no lastKnownDay', () => {
    const crop = { sownAt: '2026-04-01', bedId: 'bed-1' };

    const result = isCropInBedOnDate(crop, '2026-05-01', 'bed-1');

    expect(result).toBe(true);
  });

  it('returns false when crop bed does not match requested bed', () => {
    const crop = { sownAt: '2026-04-01', bedId: 'bed-2' };

    const result = isCropInBedOnDate(crop, '2026-05-01', 'bed-1');

    expect(result).toBe(false);
  });

  it('returns false when crop was sown after the requested date', () => {
    const crop = { sownAt: '2026-05-10', bedId: 'bed-1' };

    const result = isCropInBedOnDate(crop, '2026-05-01', 'bed-1');

    expect(result).toBe(false);
  });

  it('returns false when crop was retired before the requested date', () => {
    const crop = {
      sownAt: '2026-04-01',
      lastKnownDay: '2026-04-20',
      bedId: 'bed-1'
    };

    const result = isCropInBedOnDate(crop, '2026-05-01', 'bed-1');

    expect(result).toBe(false);
  });

  it('returns true when crop was retired on or after the requested date', () => {
    const crop = {
      sownAt: '2026-04-01',
      lastKnownDay: '2026-05-01',
      bedId: 'bed-1'
    };

    const result = isCropInBedOnDate(crop, '2026-05-01', 'bed-1');

    expect(result).toBe(true);
  });
});
