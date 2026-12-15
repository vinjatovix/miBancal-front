import type { ReactNode } from 'react';

import { keyedByContent } from '../../../shared/utils/keyedByContent';
import type { MarkdownBlock } from '../../../shared/utils/markdown/markdownTypes';
import { LegalInlineContent } from './LegalInlineContent';
import { LegalTable } from './LegalTable';
import './legalDocumentContent.css';

interface LegalDocumentContentProps {
  readonly blocks: readonly MarkdownBlock[];
}

interface EnrichedBlock {
  readonly block: MarkdownBlock;
  readonly lastHeadingId?: string;
}

function enrichBlocksWithHeadings(
  blocks: readonly MarkdownBlock[]
): readonly EnrichedBlock[] {
  let currentHeadingId: string | undefined = undefined;
  return blocks.map((block) => {
    if (block.type === 'heading') {
      currentHeadingId = block.id;
    }
    return { block, lastHeadingId: currentHeadingId };
  });
}

function renderHeading(
  level: 1 | 2 | 3 | 4 | 5 | 6,
  id: string,
  children: ReactNode,
  key: string
): ReactNode {
  switch (level) {
    case 1:
      return (
        <h1 key={key} id={id}>
          {children}
        </h1>
      );
    case 2:
      return (
        <h2 key={key} id={id}>
          {children}
        </h2>
      );
    case 3:
      return (
        <h3 key={key} id={id}>
          {children}
        </h3>
      );
    case 4:
      return (
        <h4 key={key} id={id}>
          {children}
        </h4>
      );
    case 5:
      return (
        <h5 key={key} id={id}>
          {children}
        </h5>
      );
    case 6:
      return (
        <h6 key={key} id={id}>
          {children}
        </h6>
      );
  }
}

export function LegalDocumentContent({
  blocks
}: LegalDocumentContentProps): ReactNode {
  const keyedBlocks = keyedByContent(enrichBlocksWithHeadings(blocks));

  return (
    <div className="legal-document-content">
      {keyedBlocks.map(({ key, item: { block, lastHeadingId } }) => {
        switch (block.type) {
          case 'heading':
            return renderHeading(
              block.level,
              block.id,
              <LegalInlineContent inlines={block.children} />,
              key
            );
          case 'paragraph':
            return (
              <p key={key}>
                <LegalInlineContent inlines={block.children} />
              </p>
            );
          case 'list': {
            const listItems = keyedByContent(block.items).map(
              ({ key: itemKey, item }) => (
                <li key={itemKey}>
                  <LegalInlineContent inlines={item} />
                </li>
              )
            );
            return block.ordered ? (
              <ol key={key}>{listItems}</ol>
            ) : (
              <ul key={key}>{listItems}</ul>
            );
          }
          case 'table':
            return (
              <LegalTable
                key={key}
                header={block.header}
                rows={block.rows}
                labelledBy={lastHeadingId}
              />
            );
        }
      })}
    </div>
  );
}
