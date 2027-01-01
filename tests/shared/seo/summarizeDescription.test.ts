import { describe, expect, it } from 'vitest';

import { summarizeDescription } from '../../../src/shared/seo/summarizeDescription';

describe('summarizeDescription', () => {
  it('keeps a text that fits', () => {
    const text = 'a'.repeat(160);

    expect(summarizeDescription(text)).toBe(text);
  });

  it('joins the lines of the text', () => {
    expect(summarizeDescription('  Una línea.\n\n Otra.  ')).toBe(
      'Una línea. Otra.'
    );
  });

  it('cuts a long text at a whole word without loose punctuation', () => {
    const start = 'a'.repeat(150);

    expect(summarizeDescription(`${start}, palabralarguísima`)).toBe(
      `${start}…`
    );
  });

  it('cuts a long text without spaces', () => {
    expect(summarizeDescription('a'.repeat(200))).toBe(`${'a'.repeat(159)}…`);
  });

  it('returns an empty text for a blank one', () => {
    expect(summarizeDescription(' \n ')).toBe('');
  });
});
