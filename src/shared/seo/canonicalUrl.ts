const CANONICAL_ORIGIN = 'https://www.mibancal.app';

function withoutTrailingSlashes(pathname: string): string {
  let end = pathname.length;
  while (end > 0 && pathname[end - 1] === '/') {
    end -= 1;
  }
  return pathname.slice(0, end);
}

export function toAbsoluteUrl(path: string): string {
  return `${CANONICAL_ORIGIN}${path}`;
}

export function toCanonicalUrl(pathname: string): string {
  const path = withoutTrailingSlashes(pathname.toLowerCase());
  return toAbsoluteUrl(path || '/');
}
