import { describe, expect, it } from 'vitest';

import { toCanonicalUrl } from '../../../src/shared/seo/canonicalUrl';

describe('canonicalUrl', () => {
  it('keeps the trailing slash only for the home page', () => {
    const url = toCanonicalUrl('/');

    expect(url).toBe('https://www.mibancal.app/');
  });

  it('lowercases the pathname and removes the trailing slash', () => {
    const url = toCanonicalUrl('/Plants/Tomate/');

    expect(url).toBe('https://www.mibancal.app/plants/tomate');
  });
});
