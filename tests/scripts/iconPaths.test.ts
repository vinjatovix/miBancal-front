import { readFileSync } from 'node:fs';

import { isValidElement, type ReactElement } from 'react';
import { describe, expect, it } from 'vitest';

import {
  CUSTOM_GLYPHS,
  extractSvgInner,
  formatGlyphDeclaration,
  formatSpriteSymbol,
  hasMultipleRootElements,
  SHELL_ICONS,
  TWEMOJI_ALIASES,
  TWEMOJI_PRIMARY_MAPPING
} from '../../scripts/iconPathExtraction';
import {
  ICON_ALIASES,
  SHELL_GLYPHS
} from '../../src/shared/components/Icon/iconPaths';

describe('extractSvgInner', () => {
  it('extracts inner tags from svg element string', () => {
    const sample =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 36"><path fill="#FF0000" d="M1 1"/></svg>';

    const inner = extractSvgInner(sample);

    expect(inner).toBe('<path fill="#FF0000" d="M1 1"/>');
  });

  it('throws when svg tags are not present', () => {
    const invalidSample = '<div>not an svg</div>';

    expect(() => extractSvgInner(invalidSample)).toThrow();
  });
});

describe('hasMultipleRootElements', () => {
  it.each([
    ['<path d="M1 1"/>', false],
    ['<path d="M1 1"/><circle cx="1" cy="1" r="1"/>', true],
    ['<g><path d="M1 1"/><circle cx="1" cy="1" r="1"/></g>', false],
    ['<rect x="0" y="0"/><path d="M1 1"/>', true]
  ])('determines root multiplicity for %s as %s', (markup, expected) => {
    const result = hasMultipleRootElements(markup);

    expect(result).toBe(expected);
  });
});

describe('formatGlyphDeclaration', () => {
  it('formats single child element without fragment wrapper', () => {
    const markup = '<path d="M1 1"/>';

    const result = formatGlyphDeclaration('test', markup);

    expect(result).toBe('const testGlyph = (\n  <path d="M1 1"/>\n);');
  });

  it('formats multiple child elements with fragment wrapper', () => {
    const markup = '<path d="M1 1"/><circle cx="1" cy="1" r="1"/>';

    const result = formatGlyphDeclaration('test', markup);

    expect(result).toBe(
      'const testGlyph = (\n  <>\n    <path d="M1 1"/><circle cx="1" cy="1" r="1"/>\n  </>\n);'
    );
  });
});

describe('formatSpriteSymbol', () => {
  it('names the drawing and writes its attributes as plain svg', () => {
    const symbol = formatSpriteSymbol(
      'test',
      '<path strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>'
    );

    expect(symbol).toBe(
      '<g id="test"><path stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g>'
    );
  });
});

describe('generated icon files', () => {
  const sprite = new DOMParser().parseFromString(
    readFileSync('src/shared/components/Icon/iconSprite.svg', 'utf8'),
    'image/svg+xml'
  );
  const spriteIcons = [
    ...Object.keys(TWEMOJI_PRIMARY_MAPPING),
    ...Object.keys(CUSTOM_GLYPHS)
  ].filter((name) => !SHELL_ICONS.includes(name));

  it('bundles exactly the icons of the application shell', () => {
    expect(new Set(Object.keys(SHELL_GLYPHS))).toEqual(new Set(SHELL_ICONS));
  });

  it('keeps every other icon in the svg file, once', () => {
    const ids = [...sprite.documentElement.children].map(({ id }) => id);

    expect(ids).toHaveLength(spriteIcons.length);
    expect(new Set(ids)).toEqual(new Set(spriteIcons));
  });

  it.each(spriteIcons)('draws %s in the svg file', (name) => {
    expect(sprite.getElementById(name)?.childElementCount).toBeGreaterThan(0);
  });

  it.each([
    'clover',
    'fallen_leaf',
    'knot',
    'pickaxe',
    'pinching_hand',
    'spoon'
  ])('keeps the garden work icon %s out of the initial bundle', (name) => {
    expect(sprite.getElementById(name)?.childElementCount).toBeGreaterThan(0);
    expect(SHELL_ICONS).not.toContain(name);
  });

  it('points every alias to an icon that exists', () => {
    const icons = [...SHELL_ICONS, ...spriteIcons];

    expect(ICON_ALIASES).toEqual(TWEMOJI_ALIASES);
    expect(icons).toEqual(expect.arrayContaining(Object.values(ICON_ALIASES)));
  });

  it('draws the info icon with a round dot and a centred stem', () => {
    const glyph = SHELL_GLYPHS.info as ReactElement<{ d: string }>;

    expect(isValidElement(glyph)).toBe(true);
    expect(glyph.props.d).toBe(
      'M18 2a16 16 0 1 0 16 16A16 16 0 0 0 18 2zm0 11a2 2 0 1 1 2-2 2 2 0 0 1-2 2zm1.5 14h-3v-11h3z'
    );
  });
});
