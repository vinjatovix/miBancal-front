import { beforeEach, describe, expect, it } from 'vitest';

import { toHeadingId } from '../../../../src/shared/utils/markdown/toHeadingId';

describe('toHeadingId', () => {
  let used: Set<string>;

  beforeEach(() => {
    used = new Set();
  });

  it('normalizes accents and converts to lowercase hyphen-separated slug', () => {
    const result = toHeadingId('Política de Privacidad', used);

    expect(result).toBe('politica-de-privacidad');
    expect(used.has('politica-de-privacidad')).toBe(true);
  });

  it('replaces non-alphanumeric characters with single hyphen without leading or trailing hyphens', () => {
    const result = toHeadingId('1. Datos del titular', used);

    expect(result).toBe('1-datos-del-titular');
  });

  it('appends incrementing suffixes when identical slugs are used', () => {
    const first = toHeadingId('Sección', used);
    const second = toHeadingId('Sección', used);
    const third = toHeadingId('Sección', used);

    expect(first).toBe('seccion');
    expect(second).toBe('seccion-2');
    expect(third).toBe('seccion-3');
  });

  it('generates non-empty fallback id when text contains no alphanumeric characters', () => {
    const result = toHeadingId('--- !!! ---', used);

    expect(result).not.toBe('');
    expect(used.has(result)).toBe(true);
  });
});
