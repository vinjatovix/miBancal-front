import { describe, expect, it } from 'vitest';

import {
  toAbsoluteUrl,
  toCanonicalUrl
} from '../../../src/shared/seo/canonicalUrl';

describe('canonicalUrl', () => {
  it('prepends the primary origin and keeps the case and the encoding', () => {
    expect(toAbsoluteUrl('/families/Lili%C3%A1ceas')).toBe(
      'https://www.mibancal.app/families/Lili%C3%A1ceas'
    );
  });

  it('keeps the trailing slash only for the home page', () => {
    const url = toCanonicalUrl('/');

    expect(url).toBe('https://www.mibancal.app/');
  });

  it('lowercases the pathname and removes the trailing slash', () => {
    const url = toCanonicalUrl('/Plants/Tomate/');

    expect(url).toBe('https://www.mibancal.app/plants/tomate');
  });
});
