import { describe, expect, it } from 'vitest';

import { formatQuantity } from '../../../src/shared/utils/formatQuantity';

describe('formatQuantity', () => {
  it.each([
    [0.04, '0,04'],
    [800, '800'],
    [12.5, '12,5'],
    [0.123456789, '0,123456789'],
    [12500.25, '12.500,25']
  ])('writes %d as %s without rounding', (value, expected) => {
    expect(formatQuantity(value)).toBe(expected);
  });
});
