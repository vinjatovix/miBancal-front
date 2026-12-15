export function nextHighlightedIndex(
  key: string,
  current: number,
  count: number
): number {
  if (count === 0) return -1;
  if (key === 'ArrowDown') return current < count - 1 ? current + 1 : 0;
  if (key === 'ArrowUp') return current > 0 ? current - 1 : count - 1;
  return current;
}
