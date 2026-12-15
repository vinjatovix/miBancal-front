import { describe, expect, it } from 'vitest';

import { parseMarkdownBlocks } from '../../../../src/shared/utils/markdown/parseMarkdownBlocks';

describe('parseMarkdownBlocks', () => {
  it('returns empty array when source is empty', () => {
    const result = parseMarkdownBlocks('');

    expect(result).toEqual([]);
  });

  it('parses headings level 1 to 6 with unique ids and treats level 7 as paragraph', () => {
    const source = [
      '# Título Principal',
      '## Subtítulo',
      '### Nivel 3',
      '#### Nivel 4',
      '##### Nivel 5',
      '###### Nivel 6',
      '####### Nivel 7'
    ].join('\n\n');

    const result = parseMarkdownBlocks(source);

    expect(result).toEqual([
      {
        type: 'heading',
        level: 1,
        id: 'titulo-principal',
        children: [{ type: 'text', value: 'Título Principal' }]
      },
      {
        type: 'heading',
        level: 2,
        id: 'subtitulo',
        children: [{ type: 'text', value: 'Subtítulo' }]
      },
      {
        type: 'heading',
        level: 3,
        id: 'nivel-3',
        children: [{ type: 'text', value: 'Nivel 3' }]
      },
      {
        type: 'heading',
        level: 4,
        id: 'nivel-4',
        children: [{ type: 'text', value: 'Nivel 4' }]
      },
      {
        type: 'heading',
        level: 5,
        id: 'nivel-5',
        children: [{ type: 'text', value: 'Nivel 5' }]
      },
      {
        type: 'heading',
        level: 6,
        id: 'nivel-6',
        children: [{ type: 'text', value: 'Nivel 6' }]
      },
      {
        type: 'paragraph',
        children: [{ type: 'text', value: '####### Nivel 7' }]
      }
    ]);
  });

  it('joins consecutive paragraph lines with a space and parses multiline links', () => {
    const source =
      'Primer párrafo con [Términos de\nUso](./terminos-de-uso.md)\ncontinuación del texto.';

    const result = parseMarkdownBlocks(source);

    expect(result).toEqual([
      {
        type: 'paragraph',
        children: [
          { type: 'text', value: 'Primer párrafo con ' },
          {
            type: 'link',
            href: './terminos-de-uso.md',
            children: [{ type: 'text', value: 'Términos de Uso' }]
          },
          { type: 'text', value: ' continuación del texto.' }
        ]
      }
    ]);
  });

  it('parses unordered list with hyphen and asterisk, supporting indented line continuation', () => {
    const source = [
      '- Primer elemento',
      '  continuación del primer elemento',
      '* Segundo elemento'
    ].join('\n');

    const result = parseMarkdownBlocks(source);

    expect(result).toEqual([
      {
        type: 'list',
        ordered: false,
        items: [
          [
            {
              type: 'text',
              value: 'Primer elemento continuación del primer elemento'
            }
          ],
          [{ type: 'text', value: 'Segundo elemento' }]
        ]
      }
    ]);
  });

  it('parses ordered list with numbers and indented continuation', () => {
    const source = [
      '1. Primer paso',
      '   detalles del paso',
      '2. Segundo paso'
    ].join('\n');

    const result = parseMarkdownBlocks(source);

    expect(result).toEqual([
      {
        type: 'list',
        ordered: true,
        items: [
          [{ type: 'text', value: 'Primer paso detalles del paso' }],
          [{ type: 'text', value: 'Segundo paso' }]
        ]
      }
    ]);
  });

  it('parses GFM table with blank lines and CRLF line endings', () => {
    const source =
      '| Col A | Col B |\r\n| --- | --- |\r\n| 1 | 2 |\r\n\r\nTexto posterior.';

    const result = parseMarkdownBlocks(source);

    expect(result).toEqual([
      {
        type: 'table',
        header: [
          [{ type: 'text', value: 'Col A' }],
          [{ type: 'text', value: 'Col B' }]
        ],
        rows: [[[{ type: 'text', value: '1' }], [{ type: 'text', value: '2' }]]]
      },
      {
        type: 'paragraph',
        children: [{ type: 'text', value: 'Texto posterior.' }]
      }
    ]);
  });

  it('treats blockquotes, code blocks and raw HTML as regular paragraph text', () => {
    const source = [
      '> Una cita textual',
      '```js\nconst x = 1;\n```',
      '<div class="raw">Contenido HTML</div>'
    ].join('\n\n');

    const result = parseMarkdownBlocks(source);

    expect(result).toHaveLength(3);
    expect(result[0]).toEqual({
      type: 'paragraph',
      children: [{ type: 'text', value: '> Una cita textual' }]
    });
    expect(result[1]?.type).toBe('paragraph');
    expect(result[2]).toEqual({
      type: 'paragraph',
      children: [
        { type: 'text', value: '<div class="raw">Contenido HTML</div>' }
      ]
    });
  });

  it.each([
    ['corrupted delimiters', '***[][](())***'],
    ['only symbols', '#%&/$!?¿¡'],
    ['mixed unicode and null characters', '\u0000\uFFFD\u200B# hello']
  ])('does not throw an exception on unusual input: %s', (_, input) => {
    expect(() => parseMarkdownBlocks(input)).not.toThrow();
  });
});
