import { describe, expect, it } from 'vitest';

import { formatCivilDate } from '../../../src/shared/utils/formatCivilDate';

describe('formatCivilDate', () => {
  it('formats a calendar day in Spanish without shifting it to UTC', () => {
    expect(formatCivilDate('2026-03-01')).toBe('01 mar 2026');
  });

  it('returns the original text when it is not a calendar day', () => {
    expect(formatCivilDate('sin fecha')).toBe('sin fecha');
  });
});
