import { describe, expect, it } from 'vitest';

import { isJsonObjectText } from '../../../src/shared/utils/isJsonObjectText';

describe('isJsonObjectText', () => {
  it.each([
    ['an empty object', '{}'],
    ['an object with content', '{"formatVersion":1,"beds":[]}']
  ])('returns true for %s', (_, text) => {
    expect(isJsonObjectText(text)).toBe(true);
  });

  it.each([
    ['an empty text', ''],
    ['plain text', 'not json'],
    ['an array', '[]'],
    ['null', 'null'],
    ['a number', '42'],
    ['a string', '"text"']
  ])('returns false for %s without throwing', (_, text) => {
    expect(() => isJsonObjectText(text)).not.toThrow();
    expect(isJsonObjectText(text)).toBe(false);
  });
});
