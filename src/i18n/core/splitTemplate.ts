export type TemplateSegment =
  | { readonly type: 'text'; readonly value: string }
  | { readonly type: 'slot'; readonly name: string };

const SLOT_REGEX = /\{(\w+)\}/g;

export function splitTemplate(text: string): readonly TemplateSegment[] {
  if (text.length === 0) {
    return [];
  }

  const segments: TemplateSegment[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = SLOT_REGEX.exec(text)) !== null) {
    if (match.index > lastIndex) {
      segments.push({
        type: 'text',
        value: text.slice(lastIndex, match.index)
      });
    }

    segments.push({
      type: 'slot',
      name: match[1]
    });

    lastIndex = SLOT_REGEX.lastIndex;
  }

  if (lastIndex < text.length) {
    segments.push({
      type: 'text',
      value: text.slice(lastIndex)
    });
  }

  return segments;
}
