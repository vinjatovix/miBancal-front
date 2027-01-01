const MAX_DESCRIPTION_LENGTH = 160;
const ELLIPSIS = '…';

export function summarizeDescription(text: string): string {
  const singleLine = text.replace(/\s+/g, ' ').trim();
  if (singleLine.length <= MAX_DESCRIPTION_LENGTH) return singleLine;

  const cut = singleLine.slice(0, MAX_DESCRIPTION_LENGTH);
  const lastSpace = cut.lastIndexOf(' ');
  const wholeWords = cut.slice(
    0,
    lastSpace > 0 ? lastSpace : MAX_DESCRIPTION_LENGTH - ELLIPSIS.length
  );
  return `${wholeWords.replace(/[,;:.(]$/, '')}${ELLIPSIS}`;
}
