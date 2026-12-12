import { describe, expect, it } from 'vitest';

import { toServerAlternation } from '../../../src/shared/seo/routePatternRegex';

function compile(alternation: string): RegExp {
  return new RegExp(alternation.replace('(?i)', ''), 'i');
}

describe('toServerAlternation', () => {
  it.each([
    ['/', '(?i)^(?:/)$'],
    ['/plants/:slug', '(?i)^(?:/plants/[^/]+)$'],
    ['/locations/:id/layout', '(?i)^(?:/locations/[^/]+/layout)$']
  ])('converts %s into %s', (pattern, expected) => {
    const expression = toServerAlternation([pattern]);

    expect(expression).toBe(expected);
  });

  it('escapes literal characters with a regex meaning', () => {
    const expression = toServerAlternation(['/garden-inputs/file.v2']);

    expect(expression).toBe('(?i)^(?:/garden\\-inputs/file\\.v2)$');
  });

  const alternation = toServerAlternation(['/plants', '/plants/:slug']);

  it('joins the patterns into a single case-insensitive anchored expression', () => {
    expect(alternation).toBe('(?i)^(?:/plants|/plants/[^/]+)$');
  });

  it.each([['/PLANTS'], ['/plants/tomate']])('accepts %s', (path) => {
    const isMatch = compile(alternation).test(path);

    expect(isMatch).toBe(true);
  });

  it.each([['/plants/a/b'], ['/plantsx'], ['/no-existe']])(
    'rejects %s',
    (path) => {
      const isMatch = compile(alternation).test(path);

      expect(isMatch).toBe(false);
    }
  );
});
