import { describe, expect, it } from 'vitest';

import {
  findCaddyfileFindings,
  renderAppRouteMatcher,
  renderNoindexRouteMatcher,
  replaceRouteMatchers
} from '../../scripts/caddyRoutesBlock';
import { ROUTE_CATALOG } from '../../src/shared/seo/routeCatalog';

function regexOf(line: string): RegExp {
  const alternation = line.trim().split(' ').at(-1) ?? '';
  return new RegExp(alternation.replace('(?i)', ''), 'i');
}

const SMALL_CATALOG = ROUTE_CATALOG.filter((entry) =>
  ['/plants', '/login'].includes(entry.pattern)
);

const CADDYFILE = `:80 {
\t@noindexRoute {
\t\texpression \`"{$SITE_ENV}" == "production"\`
\t\tpath_regexp noindexRoute (?i)^(?:/old)$
\t}
\t@appRoute path_regexp appRoute (?i)^(?:/old)$
}
`;

describe('renderAppRouteMatcher', () => {
  const line = renderAppRouteMatcher(ROUTE_CATALOG);
  const regex = regexOf(line);

  it('declares the app route path expression', () => {
    expect(line).toMatch(/^@appRoute path_regexp appRoute \(\?i\)\^/);
  });

  it.each([
    ['/'],
    ['/plants/tomate'],
    ['/PLANTS'],
    ['/locations/1/layout'],
    ['/dev/design-system']
  ])('serves the app shell for the catalog route %s', (path) => {
    expect(regex.test(path)).toBe(true);
  });

  it.each([['/no-existe'], ['/beds'], ['/beds/1'], ['/plants/tomate/extra']])(
    'leaves the unknown route %s out',
    (path) => {
      expect(regex.test(path)).toBe(false);
    }
  );
});

describe('renderNoindexRouteMatcher', () => {
  const regex = regexOf(renderNoindexRouteMatcher(ROUTE_CATALOG));

  it('declares the noindex path expression', () => {
    expect(renderNoindexRouteMatcher(ROUTE_CATALOG)).toMatch(
      /^path_regexp noindexRoute \(\?i\)\^/
    );
  });

  it.each([
    ['/login'],
    ['/locations/1/layout'],
    ['/plants/new'],
    ['/dev/design-system']
  ])('includes the private or development route %s', (path) => {
    expect(regex.test(path)).toBe(true);
  });

  it.each([['/plants'], ['/plants/tomate'], ['/legal']])(
    'leaves the public route %s indexable',
    (path) => {
      expect(regex.test(path)).toBe(false);
    }
  );
});

describe('replaceRouteMatchers', () => {
  it('rewrites both generated lines keeping their indentation', () => {
    const result = replaceRouteMatchers(CADDYFILE, SMALL_CATALOG);

    expect(result).toContain(`\t${renderAppRouteMatcher(SMALL_CATALOG)}\n`);
    expect(result).toContain(
      `\t\t${renderNoindexRouteMatcher(SMALL_CATALOG)}\n`
    );
    expect(result).not.toContain('/old');
  });

  it('is idempotent', () => {
    const once = replaceRouteMatchers(CADDYFILE, SMALL_CATALOG);

    expect(replaceRouteMatchers(once, SMALL_CATALOG)).toBe(once);
  });

  it('fails when the app route matcher is missing', () => {
    const withoutAppRoute = CADDYFILE.replace(/\t@appRoute .*\n/, '');

    expect(() => replaceRouteMatchers(withoutAppRoute, SMALL_CATALOG)).toThrow(
      '@appRoute'
    );
  });

  it('fails when the app route matcher is duplicated', () => {
    const duplicated = CADDYFILE.replace(/(\t@appRoute .*\n)/, '$1$1');

    expect(() => replaceRouteMatchers(duplicated, SMALL_CATALOG)).toThrow(
      '@appRoute'
    );
  });

  it('fails when the noindex route expression is missing', () => {
    const withoutNoindex = CADDYFILE.replace(
      /\t\tpath_regexp noindexRoute .*\n/,
      ''
    );

    expect(() => replaceRouteMatchers(withoutNoindex, SMALL_CATALOG)).toThrow(
      'noindexRoute'
    );
  });
});

describe('findCaddyfileFindings', () => {
  it('reports nothing for a clean configuration', () => {
    expect(findCaddyfileFindings(CADDYFILE)).toEqual([]);
  });

  it('allows a hash character that does not start the line', () => {
    const findings = findCaddyfileFindings(':80 {\n\tredir /docs /#ayuda\n}\n');

    expect(findings).toEqual([]);
  });

  it('reports template delimiters and comment lines', () => {
    const findings = findCaddyfileFindings(
      ':80 {\n\t# comentario\n\trespond "{{.Host}}"\n}\n'
    );

    expect(findings).toEqual([
      { line: 2, message: expect.stringContaining('#') },
      { line: 3, message: expect.stringContaining('{{') }
    ]);
  });
});
