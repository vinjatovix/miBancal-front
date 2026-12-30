import { describe, expect, it } from 'vitest';

import { isCropInBedOnDate } from '../../../../src/pages/cultivationLog/utils/cropDateFilter';

describe('cropDateFilter', () => {
  it('returns true when crop entered the bed before the date and has no lastKnownDay', () => {
    const crop = { enteredAt: '2026-04-01', bedId: 'bed-1' };

    const result = isCropInBedOnDate(crop, '2026-05-01', 'bed-1');

    expect(result).toBe(true);
  });

  it('returns false when crop bed does not match requested bed', () => {
    const crop = { enteredAt: '2026-04-01', bedId: 'bed-2' };

    const result = isCropInBedOnDate(crop, '2026-05-01', 'bed-1');

    expect(result).toBe(false);
  });

  it('returns false when crop entered the bed after the requested date', () => {
    const crop = { enteredAt: '2026-05-10', bedId: 'bed-1' };

    const result = isCropInBedOnDate(crop, '2026-05-01', 'bed-1');

    expect(result).toBe(false);
  });

  it('returns false when crop was retired before the requested date', () => {
    const crop = {
      enteredAt: '2026-04-01',
      lastKnownDay: '2026-04-20',
      bedId: 'bed-1'
    };

    const result = isCropInBedOnDate(crop, '2026-05-01', 'bed-1');

    expect(result).toBe(false);
  });

  it('returns true when crop was retired on or after the requested date', () => {
    const crop = {
      enteredAt: '2026-04-01',
      lastKnownDay: '2026-05-01',
      bedId: 'bed-1'
    };

    const result = isCropInBedOnDate(crop, '2026-05-01', 'bed-1');

    expect(result).toBe(true);
  });

  it('counts the day the crop entered the bed', () => {
    const crop = { enteredAt: '2026-05-01', bedId: 'bed-1' };

    const result = isCropInBedOnDate(crop, '2026-05-01', 'bed-1');

    expect(result).toBe(true);
  });

  it.each([
    ['the day before the move', '2026-05-09', true],
    ['the day of the move', '2026-05-10', false],
    ['after the move', '2026-05-11', false]
  ])('places a crop moved to another bed on %s', (_case, date, expected) => {
    const crop = {
      enteredAt: '2026-04-01',
      movedAwayAt: '2026-05-10',
      bedId: 'bed-1'
    };

    expect(isCropInBedOnDate(crop, date, 'bed-1')).toBe(expected);
  });
});
