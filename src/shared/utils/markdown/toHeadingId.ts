export function toHeadingId(text: string, used: Set<string>): string {
  const normalized = text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

  const slug = normalized
    .split(/[^a-z0-9]+/)
    .filter((part) => part.length > 0)
    .join('-');

  const base = slug || 'seccion';

  let candidate = base;
  let counter = 2;
  while (used.has(candidate)) {
    candidate = `${base}-${counter}`;
    counter += 1;
  }

  used.add(candidate);
  return candidate;
}
