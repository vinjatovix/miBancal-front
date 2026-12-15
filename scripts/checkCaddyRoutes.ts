import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { ROUTE_CATALOG } from '../src/shared/seo/routeCatalog.ts';
import {
  findCaddyfileFindings,
  replaceRouteMatchers
} from './caddyRoutesBlock.ts';
import { formatFinding } from './findings.ts';

const caddyfile = readFileSync(join(process.cwd(), 'Caddyfile'), 'utf8');

function generationFindings(): string[] {
  try {
    return replaceRouteMatchers(caddyfile, ROUTE_CATALOG) === caddyfile
      ? []
      : [
          'Caddyfile - los matchers de rutas no coinciden con el catálogo: ejecuta npm run caddy:routes'
        ];
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    return [`Caddyfile - ${reason}`];
  }
}

const findings = [
  ...generationFindings(),
  ...findCaddyfileFindings(caddyfile).map((finding) =>
    formatFinding({ ...finding, file: 'Caddyfile' })
  )
];

if (findings.length > 0) {
  process.stderr.write(`${findings.join('\n')}\n`);
  process.exitCode = 1;
}
