import { describe, expect, it } from 'vitest';

import { validateDateRange } from '../../../../src/pages/journal/utils/dateRange';

describe('validateDateRange', () => {
  it.each([
    [undefined, undefined],
    ['2026-12-01', undefined],
    [undefined, '2026-12-31'],
    ['2026-12-01', '2026-12-31'],
    ['2026-12-15', '2026-12-15']
  ])('accepts valid date range (%s, %s)', (from, to) => {
    expect(validateDateRange(from, to)).toEqual({ ok: true });
  });

  it('rejects reversed date range where from is after to', () => {
    expect(validateDateRange('2026-12-31', '2026-12-01')).toEqual({
      ok: false,
      field: 'from'
    });
  });
});
