import { describe, expect, it } from 'vitest';

import { parseMarkdownTable } from '../../../../src/shared/utils/markdown/parseMarkdownTable';

describe('parseMarkdownTable', () => {
  it('parses valid GFM table with trimmed cells parsed inline', () => {
    const lines = [
      '| Cabecera 1 | **Cabecera 2** |',
      '| --- | :---: |',
      '| valor 1 | [enlace](https://example.com) |'
    ];

    const result = parseMarkdownTable(lines);

    expect(result).toEqual({
      type: 'table',
      header: [
        [{ type: 'text', value: 'Cabecera 1' }],
        [{ type: 'strong', children: [{ type: 'text', value: 'Cabecera 2' }] }]
      ],
      rows: [
        [
          [{ type: 'text', value: 'valor 1' }],
          [
            {
              type: 'link',
              href: 'https://example.com',
              children: [{ type: 'text', value: 'enlace' }]
            }
          ]
        ]
      ]
    });
  });

  it('pads short rows with empty cells and truncates rows longer than header columns', () => {
    const lines = [
      '| Col 1 | Col 2 | Col 3 |',
      '| --- | --- | --- |',
      '| solo una |',
      '| uno | dos | tres | cuatro sobrante |'
    ];

    const result = parseMarkdownTable(lines);

    expect(result).toEqual({
      type: 'table',
      header: [
        [{ type: 'text', value: 'Col 1' }],
        [{ type: 'text', value: 'Col 2' }],
        [{ type: 'text', value: 'Col 3' }]
      ],
      rows: [
        [[{ type: 'text', value: 'solo una' }], [], []],
        [
          [{ type: 'text', value: 'uno' }],
          [{ type: 'text', value: 'dos' }],
          [{ type: 'text', value: 'tres' }]
        ]
      ]
    });
  });

  it('returns null when separator row is missing or invalid', () => {
    const lines = ['| Col 1 | Col 2 |', '| valor 1 | valor 2 |'];

    const result = parseMarkdownTable(lines);

    expect(result).toBeNull();
  });

  it('returns null when lines has fewer than 2 elements', () => {
    const lines = ['| Col 1 | Col 2 |'];

    const result = parseMarkdownTable(lines);

    expect(result).toBeNull();
  });
});
