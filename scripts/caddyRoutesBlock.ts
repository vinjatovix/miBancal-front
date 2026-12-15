import type { Finding } from './findings.ts';
import type { RouteCatalogEntry } from '../src/shared/seo/routeCatalog.ts';
import { toServerAlternation } from '../src/shared/seo/routePatternRegex.ts';

const APP_ROUTE_PREFIX = '@appRoute ';
const NOINDEX_ROUTE_PREFIX = 'path_regexp noindexRoute ';

function patternsOf(catalog: readonly RouteCatalogEntry[]): string[] {
  return catalog.map((entry) => entry.pattern);
}

export function renderAppRouteMatcher(
  catalog: readonly RouteCatalogEntry[]
): string {
  return `${APP_ROUTE_PREFIX}path_regexp appRoute ${toServerAlternation(
    patternsOf(catalog)
  )}`;
}

export function renderNoindexRouteMatcher(
  catalog: readonly RouteCatalogEntry[]
): string {
  const hidden = catalog.filter((entry) => entry.indexing !== 'public');
  return `${NOINDEX_ROUTE_PREFIX}${toServerAlternation(patternsOf(hidden))}`;
}

function replaceUniqueLine(
  lines: string[],
  prefix: string,
  replacement: string
): string[] {
  const indexes = lines.flatMap((line, index) =>
    line.trimStart().startsWith(prefix) ? [index] : []
  );
  if (indexes.length !== 1) {
    throw new Error(
      `El Caddyfile debe tener exactamente una línea «${prefix.trim()}» y tiene ${indexes.length}`
    );
  }
  return lines.map((line, index) =>
    index === indexes[0]
      ? `${line.slice(0, line.length - line.trimStart().length)}${replacement}`
      : line
  );
}

export function replaceRouteMatchers(
  caddyfile: string,
  catalog: readonly RouteCatalogEntry[]
): string {
  const withAppRoute = replaceUniqueLine(
    caddyfile.split('\n'),
    APP_ROUTE_PREFIX,
    renderAppRouteMatcher(catalog)
  );
  return replaceUniqueLine(
    withAppRoute,
    NOINDEX_ROUTE_PREFIX,
    renderNoindexRouteMatcher(catalog)
  ).join('\n');
}

function lineFindings(line: string, index: number): Finding[] {
  const findings: Finding[] = [];
  if (line.trimStart().startsWith('#')) {
    findings.push({
      line: index + 1,
      message: 'Comentario («#») no permitido en el Caddyfile'
    });
  }
  if (line.includes('{{')) {
    findings.push({
      line: index + 1,
      message: '«{{» no permitido: Railpack podría interpretarlo como plantilla'
    });
  }
  return findings;
}

export function findCaddyfileFindings(caddyfile: string): Finding[] {
  return caddyfile.split('\n').flatMap(lineFindings);
}
