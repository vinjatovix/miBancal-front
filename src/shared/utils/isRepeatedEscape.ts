export function isRepeatedEscape({
  key,
  repeat
}: Pick<KeyboardEvent, 'key' | 'repeat'>): boolean {
  return key === 'Escape' && repeat;
}
