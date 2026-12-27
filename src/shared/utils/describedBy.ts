export function describedBy(
  ...ids: readonly (string | false | undefined)[]
): string | undefined {
  return ids.filter(Boolean).join(' ') || undefined;
}
