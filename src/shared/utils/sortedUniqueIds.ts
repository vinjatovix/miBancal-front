export function compareIds(left: string, right: string): number {
  if (left === right) return 0;
  return left < right ? -1 : 1;
}

export function sortedUniqueIds(ids: Iterable<string>): string[] {
  return [...new Set(ids)].sort(compareIds);
}
