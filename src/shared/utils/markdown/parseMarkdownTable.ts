import type { MarkdownBlock, MarkdownInline } from './markdownTypes';
import { parseMarkdownInline } from './parseMarkdownInline';

const SEPARATOR_CELL_REGEX = /^:?-+:?$/;

function splitRow(line: string): string[] {
  let content = line.trim();
  if (content.startsWith('|')) {
    content = content.slice(1);
  }
  if (content.endsWith('|')) {
    content = content.slice(0, -1);
  }
  return content.split('|').map((cell) => cell.trim());
}

function isValidSeparator(cells: readonly string[]): boolean {
  if (cells.length === 0) {
    return false;
  }
  return cells.every((cell) => SEPARATOR_CELL_REGEX.test(cell));
}

export function parseMarkdownTable(
  lines: readonly string[]
): MarkdownBlock | null {
  if (lines.length < 2) {
    return null;
  }

  const rawHeader = splitRow(lines[0]);
  const rawSeparator = splitRow(lines[1]);

  if (!isValidSeparator(rawSeparator) || rawHeader.length === 0) {
    return null;
  }

  const numCols = rawHeader.length;
  const header: readonly (readonly MarkdownInline[])[] = rawHeader.map((cell) =>
    parseMarkdownInline(cell)
  );

  const rows: (readonly (readonly MarkdownInline[])[])[] = [];

  for (let i = 2; i < lines.length; i += 1) {
    const rawCells = splitRow(lines[i]);
    const normalizedCells: (readonly MarkdownInline[])[] = [];

    for (let col = 0; col < numCols; col += 1) {
      if (col < rawCells.length) {
        normalizedCells.push(parseMarkdownInline(rawCells[col]));
      } else {
        normalizedCells.push([]);
      }
    }

    rows.push(normalizedCells);
  }

  return {
    type: 'table',
    header,
    rows
  };
}
