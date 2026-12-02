import type { MarkdownBlock, MarkdownInline } from './markdownTypes';
import { parseMarkdownInline } from './parseMarkdownInline';
import { parseMarkdownTable } from './parseMarkdownTable';
import { toHeadingId } from './toHeadingId';

const HEADING_REGEX = /^(#{1,6})\s+(\S.*)$/;
const UNORDERED_ITEM_REGEX = /^[-*]\s+(\S.*)$/;
const ORDERED_ITEM_REGEX = /^\d+\.\s+(\S.*)$/;
const INDENT_CONTINUATION_REGEX = /^\s{2,}(\S.*)$/;

function parseHeading(
  lines: readonly string[],
  used: Set<string>
): MarkdownBlock | null {
  if (lines.length !== 1) {
    return null;
  }
  const match = HEADING_REGEX.exec(lines[0].trim());
  if (!match) {
    return null;
  }
  const level = match[1].length as 1 | 2 | 3 | 4 | 5 | 6;
  const rawText = match[2].trim();
  const id = toHeadingId(rawText, used);
  const children = parseMarkdownInline(rawText);
  return {
    type: 'heading',
    level,
    id,
    children
  };
}

function parseList(lines: readonly string[]): MarkdownBlock | null {
  const firstLine = lines[0].trim();
  const isUnordered = UNORDERED_ITEM_REGEX.test(firstLine);
  const isOrdered = ORDERED_ITEM_REGEX.test(firstLine);

  if (!isUnordered && !isOrdered) {
    return null;
  }

  const itemsText: string[] = [];

  for (const line of lines) {
    const unorderMatch = UNORDERED_ITEM_REGEX.exec(line.trim());
    const orderMatch = ORDERED_ITEM_REGEX.exec(line.trim());
    const indentMatch = INDENT_CONTINUATION_REGEX.exec(line);

    if (unorderMatch) {
      itemsText.push(unorderMatch[1].trim());
    } else if (orderMatch) {
      itemsText.push(orderMatch[1].trim());
    } else if (indentMatch && itemsText.length > 0) {
      itemsText[itemsText.length - 1] += ` ${indentMatch[1].trim()}`;
    } else if (itemsText.length > 0) {
      itemsText[itemsText.length - 1] += ` ${line.trim()}`;
    }
  }

  const items: readonly (readonly MarkdownInline[])[] = itemsText.map((text) =>
    parseMarkdownInline(text)
  );

  return {
    type: 'list',
    ordered: isOrdered,
    items
  };
}

function parseParagraph(lines: readonly string[]): MarkdownBlock {
  const joined = lines.map((line) => line.trim()).join(' ');
  return {
    type: 'paragraph',
    children: parseMarkdownInline(joined)
  };
}

export function parseMarkdownBlocks(source: string): readonly MarkdownBlock[] {
  const clean = source.replaceAll('\r\n', '\n').trim();
  if (clean.length === 0) {
    return [];
  }

  const chunks = clean.split(/\n\s*\n+/);
  const blocks: MarkdownBlock[] = [];
  const usedHeadingIds = new Set<string>();

  for (const chunk of chunks) {
    const lines = chunk.split('\n').filter((line) => line.trim().length > 0);
    if (lines.length === 0) {
      continue;
    }

    const heading = parseHeading(lines, usedHeadingIds);
    if (heading) {
      blocks.push(heading);
      continue;
    }

    const table = parseMarkdownTable(lines);
    if (table) {
      blocks.push(table);
      continue;
    }

    const list = parseList(lines);
    if (list) {
      blocks.push(list);
      continue;
    }

    blocks.push(parseParagraph(lines));
  }

  return blocks;
}
