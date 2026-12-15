import { formatDecimal } from '../../../src/shared/utils/formatDecimal';

describe('formatDecimal', () => {
  it.each([
    [10, '10'],
    [12.5, '12,5'],
    [12.25, '12,3'],
    [-2.5, '-2,5'],
    [1200, '1.200']
  ])('formats %d as %s', (value, expected) => {
    expect(formatDecimal(value)).toBe(expected);
  });
});
