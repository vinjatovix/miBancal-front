import { normalizeSearchText } from '../../../src/shared/utils/normalizeSearchText';

describe('normalizeSearchText', () => {
  it.each([
    ['  Míldiu ', 'mildiu'],
    ['ARAÑA', 'arana'],
    ['Pulgón Verde', 'pulgon verde'],
    ['', '']
  ])('normalizes %j to %j', (value, expected) => {
    expect(normalizeSearchText(value)).toBe(expected);
  });
});
