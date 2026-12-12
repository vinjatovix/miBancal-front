import { describe, expect, it } from 'vitest';

import { LEGAL_DOCUMENTS } from '../../../src/shared/legal/legalDocuments';
import { LEGAL_OWNER_NAME } from '../../../src/shared/legal/legalIdentity';
import { resolveLegalHref } from '../../../src/shared/legal/resolveLegalHref';
import { parseMarkdownBlocks } from '../../../src/shared/utils/markdown/parseMarkdownBlocks';
import type {
  MarkdownBlock,
  MarkdownInline
} from '../../../src/shared/utils/markdown/markdownTypes';

function collectInlines(block: MarkdownBlock): MarkdownInline[] {
  switch (block.type) {
    case 'heading':
    case 'paragraph':
      return [...block.children];
    case 'list':
      return block.items.flat();
    case 'table':
      return [...block.header.flat(), ...block.rows.flat().flat()];
  }
}

function traverseInlines(
  inlines: readonly MarkdownInline[],
  visitor: (inline: MarkdownInline) => void
): void {
  for (const inline of inlines) {
    visitor(inline);
    if ('children' in inline) {
      traverseInlines(inline.children, visitor);
    }
  }
}

describe('actual legal documents content validation', () => {
  it.each(LEGAL_DOCUMENTS.map((doc) => [doc.id, doc]))(
    '%s has exactly one level 1 heading',
    async (_id, document) => {
      const source = await document.loadSource();
      const blocks = parseMarkdownBlocks(source);
      const level1Headings = blocks.filter(
        (b) => b.type === 'heading' && b.level === 1
      );

      expect(level1Headings).toHaveLength(1);
    }
  );

  it.each(LEGAL_DOCUMENTS.map((doc) => [doc.id, doc]))(
    '%s has clean text nodes without leftover markup and valid paragraph starts',
    async (_id, document) => {
      const source = await document.loadSource();
      const blocks = parseMarkdownBlocks(source);

      const paragraphsStartingWithPipesOrHashes = blocks.filter(
        (b) =>
          b.type === 'paragraph' &&
          b.children.length > 0 &&
          b.children[0].type === 'text' &&
          (b.children[0].value.startsWith('|') ||
            b.children[0].value.startsWith('#'))
      );
      expect(paragraphsStartingWithPipesOrHashes).toHaveLength(0);

      const allInlines = blocks.flatMap(collectInlines);
      const textNodes: string[] = [];
      traverseInlines(allInlines, (node) => {
        if (node.type === 'text') {
          textNodes.push(node.value);
        }
      });

      for (const text of textNodes) {
        expect(text).not.toContain('**');
        expect(text).not.toContain('](');
      }
    }
  );

  it.each(LEGAL_DOCUMENTS.map((doc) => [doc.id, doc]))(
    '%s resolves all links as internal or external',
    async (_id, document) => {
      const source = await document.loadSource();
      const blocks = parseMarkdownBlocks(source);
      const allInlines = blocks.flatMap(collectInlines);

      const links: string[] = [];
      traverseInlines(allInlines, (node) => {
        if (node.type === 'link') {
          links.push(node.href);
        }
      });

      for (const href of links) {
        const resolved = resolveLegalHref(href);
        expect(resolved.kind).not.toBe('text');
      }
    }
  );

  it('verifies privacy policy has at least two tables', async () => {
    const privacyDoc = LEGAL_DOCUMENTS.find(
      (doc) => doc.id === 'privacyPolicy'
    );
    if (!privacyDoc) {
      throw new Error('Privacy policy document not found');
    }

    const source = await privacyDoc.loadSource();
    const blocks = parseMarkdownBlocks(source);
    const tables = blocks.filter((b) => b.type === 'table');

    expect(tables.length).toBeGreaterThanOrEqual(2);
  });

  it('renders owner name from legal identity as literal text in legal notice', async () => {
    const legalNotice = LEGAL_DOCUMENTS.find((doc) => doc.id === 'legalNotice');
    if (!legalNotice) {
      throw new Error('Legal notice document not found');
    }

    const source = await legalNotice.loadSource();
    const blocks = parseMarkdownBlocks(source);
    const allInlines = blocks.flatMap(collectInlines);

    const textNodes: string[] = [];
    traverseInlines(allInlines, (node) => {
      if (node.type === 'text') {
        textNodes.push(node.value);
      }
    });

    const hasOwnerName = textNodes.some((text) =>
      text.includes(LEGAL_OWNER_NAME)
    );
    expect(hasOwnerName).toBe(true);
  });
});
