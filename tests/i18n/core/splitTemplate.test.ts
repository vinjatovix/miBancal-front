import { describe, expect, it } from 'vitest';

import { splitTemplate } from '../../../src/i18n/core/splitTemplate';

describe('splitTemplate', () => {
  it('returns empty array when text is empty string', () => {
    const result = splitTemplate('');

    expect(result).toEqual([]);
  });

  it('returns single text segment when there are no slots', () => {
    const result = splitTemplate('simple text without slots');

    expect(result).toEqual([
      { type: 'text', value: 'simple text without slots' }
    ]);
  });

  it('splits template with slot surrounded by text', () => {
    const result = splitTemplate('a {x} b');

    expect(result).toEqual([
      { type: 'text', value: 'a ' },
      { type: 'slot', name: 'x' },
      { type: 'text', value: ' b' }
    ]);
  });

  it('does not emit empty text segment when slot is at beginning', () => {
    const result = splitTemplate('{x} end');

    expect(result).toEqual([
      { type: 'slot', name: 'x' },
      { type: 'text', value: ' end' }
    ]);
  });

  it('does not emit empty text segment when slot is at end', () => {
    const result = splitTemplate('start {x}');

    expect(result).toEqual([
      { type: 'text', value: 'start ' },
      { type: 'slot', name: 'x' }
    ]);
  });

  it('handles isolated slot without empty text segments', () => {
    const result = splitTemplate('{x}');

    expect(result).toEqual([{ type: 'slot', name: 'x' }]);
  });

  it('splits consecutive slots without empty text segment in between', () => {
    const result = splitTemplate('{x}{y}');

    expect(result).toEqual([
      { type: 'slot', name: 'x' },
      { type: 'slot', name: 'y' }
    ]);
  });

  it.each([
    ['unclosed brace', 'a { b', [{ type: 'text', value: 'a { b' }]],
    ['empty brace', 'a {} b', [{ type: 'text', value: 'a {} b' }]],
    [
      'invalid slot characters',
      'a {b-c} d',
      [{ type: 'text', value: 'a {b-c} d' }]
    ],
    [
      'valid slot with alphanumeric and underscore',
      'a {user_1} b',
      [
        { type: 'text', value: 'a ' },
        { type: 'slot', name: 'user_1' },
        { type: 'text', value: ' b' }
      ]
    ]
  ] as const)('handles %s correctly', (_description, input, expected) => {
    const result = splitTemplate(input);

    expect(result).toEqual(expected);
  });
});
