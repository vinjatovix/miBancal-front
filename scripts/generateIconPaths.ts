import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import {
  CUSTOM_GLYPHS,
  extractSvgInner,
  formatGlyphDeclaration,
  formatSpriteSymbol,
  SHELL_ICONS,
  TWEMOJI_ALIASES,
  TWEMOJI_PRIMARY_MAPPING
} from './iconPathExtraction.ts';

const ROOT = process.cwd();
const TWEMOJI_DIR = join(ROOT, 'node_modules/@twemoji/svg');
const ICON_DIR = join(ROOT, 'src/shared/components/Icon');
const GLYPHS_FILE = join(ICON_DIR, 'iconPaths.tsx');
const SPRITE_FILE = join(ICON_DIR, 'iconSprite.svg');

type NamedGlyph = readonly [name: string, inner: string];

function readTwemoji(name: string, hex: string): NamedGlyph {
  const filePath = join(TWEMOJI_DIR, `${hex}.svg`);
  if (!existsSync(filePath)) {
    throw new Error(
      `SVG file for ${name} (${hex}.svg) not found in ${TWEMOJI_DIR}`
    );
  }
  return [name, extractSvgInner(readFileSync(filePath, 'utf8'))];
}

function readGlyphs(): NamedGlyph[] {
  const twemoji = Object.entries(TWEMOJI_PRIMARY_MAPPING).map(([name, hex]) =>
    readTwemoji(name, hex)
  );
  return [...twemoji, ...Object.entries(CUSTOM_GLYPHS)].sort(([a], [b]) =>
    a.localeCompare(b)
  );
}

function isShellGlyph([name]: NamedGlyph): boolean {
  return SHELL_ICONS.includes(name);
}

export function generateIconGlyphsContent(): string {
  const glyphs = readGlyphs();
  const shell = glyphs.filter(isShellGlyph);
  const declarations = shell.map(([name, inner]) =>
    formatGlyphDeclaration(name, inner)
  );
  const shellEntries = shell.map(([name]) => `  ${name}: ${name}Glyph`);
  const aliasEntries = Object.entries(TWEMOJI_ALIASES)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([alias, target]) => `  ${alias}: '${target}'`);
  const spriteNames = glyphs
    .filter((glyph) => !isShellGlyph(glyph))
    .map(([name]) => `  | '${name}'`);

  return [
    ...declarations,
    `export const SHELL_GLYPHS = {\n${shellEntries.join(',\n')}\n} as const;`,
    `export const ICON_ALIASES = {\n${aliasEntries.join(',\n')}\n} as const;`,
    'export type ShellIconName = keyof typeof SHELL_GLYPHS;',
    'export type IconAlias = keyof typeof ICON_ALIASES;',
    `export type SpriteIconName =\n${spriteNames.join('\n')};`,
    'export type IconName = ShellIconName | SpriteIconName | IconAlias;\n'
  ].join('\n\n');
}

export function generateIconSpriteContent(): string {
  const symbols = readGlyphs()
    .filter((glyph) => !isShellGlyph(glyph))
    .map(([name, inner]) => formatSpriteSymbol(name, inner));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 36">\n${symbols.join('\n')}\n</svg>\n`;
}

if (process.argv[1]?.endsWith('generateIconPaths.ts')) {
  writeFileSync(GLYPHS_FILE, generateIconGlyphsContent(), 'utf8');
  writeFileSync(SPRITE_FILE, generateIconSpriteContent(), 'utf8');
}
