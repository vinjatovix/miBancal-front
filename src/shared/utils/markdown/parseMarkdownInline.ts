import type { MarkdownInline } from './markdownTypes';

interface Match {
  readonly type: 'link' | 'strong' | 'emphasis';
  readonly index: number;
  readonly length: number;
  readonly inner: string;
  readonly href?: string;
}

const LINK_REGEX = /\[([^\n[\]]+)\]\(([^)\s]+)\)/;
const STRONG_REGEX = /\*\*([^\n*]+)\*\*/;
const EMPHASIS_REGEX = /\*(?!\s)([^\n*]+?)\*/;

function findNextMatch(text: string): Match | null {
  const candidates: Match[] = [];

  const linkMatch = LINK_REGEX.exec(text);
  if (linkMatch) {
    candidates.push({
      type: 'link',
      index: linkMatch.index,
      length: linkMatch[0].length,
      inner: linkMatch[1],
      href: linkMatch[2]
    });
  }

  const strongMatch = STRONG_REGEX.exec(text);
  if (strongMatch) {
    candidates.push({
      type: 'strong',
      index: strongMatch.index,
      length: strongMatch[0].length,
      inner: strongMatch[1]
    });
  }

  const emphasisMatch = EMPHASIS_REGEX.exec(text);
  if (emphasisMatch) {
    candidates.push({
      type: 'emphasis',
      index: emphasisMatch.index,
      length: emphasisMatch[0].length,
      inner: emphasisMatch[1]
    });
  }

  if (candidates.length === 0) {
    return null;
  }

  candidates.sort((a, b) => a.index - b.index);
  return candidates[0];
}

function appendNode(nodes: MarkdownInline[], node: MarkdownInline): void {
  if (node.type === 'text' && node.value.length === 0) {
    return;
  }
  const last = nodes.at(-1);
  if (last?.type === 'text' && node.type === 'text') {
    nodes[nodes.length - 1] = {
      type: 'text',
      value: last.value + node.value
    };
  } else {
    nodes.push(node);
  }
}

export function parseMarkdownInline(text: string): readonly MarkdownInline[] {
  if (text.length === 0) {
    return [];
  }

  const nodes: MarkdownInline[] = [];
  let remaining = text;

  while (remaining.length > 0) {
    const match = findNextMatch(remaining);
    if (!match) {
      appendNode(nodes, { type: 'text', value: remaining });
      break;
    }

    if (match.index > 0) {
      appendNode(nodes, {
        type: 'text',
        value: remaining.slice(0, match.index)
      });
    }

    if (match.type === 'strong') {
      appendNode(nodes, {
        type: 'strong',
        children: parseMarkdownInline(match.inner)
      });
    } else if (match.type === 'emphasis') {
      appendNode(nodes, {
        type: 'emphasis',
        children: parseMarkdownInline(match.inner)
      });
    } else if (match.type === 'link') {
      appendNode(nodes, {
        type: 'link',
        href: match.href ?? '',
        children: parseMarkdownInline(match.inner)
      });
    }

    remaining = remaining.slice(match.index + match.length);
  }

  return nodes;
}
