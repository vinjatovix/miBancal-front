import { describe, expect, it } from 'vitest';

import { parseMarkdownInline } from '../../../../src/shared/utils/markdown/parseMarkdownInline';

describe('parseMarkdownInline', () => {
  it('returns empty array when text is empty', () => {
    const result = parseMarkdownInline('');

    expect(result).toEqual([]);
  });

  it('parses strong markdown', () => {
    const result = parseMarkdownInline('texto **fuerte** normal');

    expect(result).toEqual([
      { type: 'text', value: 'texto ' },
      { type: 'strong', children: [{ type: 'text', value: 'fuerte' }] },
      { type: 'text', value: ' normal' }
    ]);
  });

  it('parses emphasis markdown and treats asterisk followed by space as literal text', () => {
    const withEmphasis = parseMarkdownInline('*énfasis*');
    const withSpace = parseMarkdownInline('* no énfasis*');

    expect(withEmphasis).toEqual([
      { type: 'emphasis', children: [{ type: 'text', value: 'énfasis' }] }
    ]);
    expect(withSpace).toEqual([{ type: 'text', value: '* no énfasis*' }]);
  });

  it('parses markdown link', () => {
    const result = parseMarkdownInline('[texto](href)');

    expect(result).toEqual([
      {
        type: 'link',
        href: 'href',
        children: [{ type: 'text', value: 'texto' }]
      }
    ]);
  });

  it('parses link nested inside strong', () => {
    const result = parseMarkdownInline('**[x](y)**');

    expect(result).toEqual([
      {
        type: 'strong',
        children: [
          {
            type: 'link',
            href: 'y',
            children: [{ type: 'text', value: 'x' }]
          }
        ]
      }
    ]);
  });

  it('parses strong nested inside link', () => {
    const result = parseMarkdownInline('[**x**](y)');

    expect(result).toEqual([
      {
        type: 'link',
        href: 'y',
        children: [
          {
            type: 'strong',
            children: [{ type: 'text', value: 'x' }]
          }
        ]
      }
    ]);
  });

  it('treats bracketed text without href as literal text', () => {
    const result = parseMarkdownInline('[Nombre y apellidos]');

    expect(result).toEqual([{ type: 'text', value: '[Nombre y apellidos]' }]);
  });

  it('treats unclosed delimiters as literal text', () => {
    const unclosedStrong = parseMarkdownInline('**sin cierre');
    const unclosedLink = parseMarkdownInline('[x](sin cierre');

    expect(unclosedStrong).toEqual([{ type: 'text', value: '**sin cierre' }]);
    expect(unclosedLink).toEqual([{ type: 'text', value: '[x](sin cierre' }]);
  });

  it('treats raw HTML as literal text', () => {
    const result = parseMarkdownInline('<b>hola</b>');

    expect(result).toEqual([{ type: 'text', value: '<b>hola</b>' }]);
  });

  it('merges contiguous text segments into a single text node', () => {
    const result = parseMarkdownInline('hola mundo');

    expect(result).toEqual([{ type: 'text', value: 'hola mundo' }]);
  });
});
